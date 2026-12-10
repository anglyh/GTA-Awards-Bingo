function parseLegacyMap(raw) {
  const map = new Map();
  for (const pair of String(raw || '').split(',')) {
    const [legacyId, userId] = pair.split('=').map((s) => (s || '').trim());
    if (/^v_[a-z0-9]{4,40}$/i.test(legacyId) && /^\d{5,25}$/.test(userId)) map.set(legacyId, userId);
  }
  return map;
}

function collectLegacyInfo(room, legacyId) {
  const profile = room.voterProfiles && room.voterProfiles[legacyId];
  let name = profile && profile.name;
  let color = profile && profile.color;
  let votes = 0;
  for (const catVotes of Object.values(room.votes || {})) {
    const v = catVotes && catVotes[legacyId];
    if (!v) continue;
    votes++;
    name = name || v.name;
    color = color || v.color;
  }
  const inHistory = (room.voteHistory || []).some((h) => h && h.voterId === legacyId);
  const isLiveOwner = Boolean(room.live && room.live.ownerVoterId === legacyId);
  return { name, color, votes, present: Boolean(profile) || votes > 0 || inHistory || isLiveOwner };
}

function migrateLegacyVoters(rooms, legacyMap, ensureUser) {
  let changed = false;
  for (const room of Object.values(rooms)) {
    if (!room || typeof room !== 'object') continue;

    const candidates = [...legacyMap.entries()]
      .map(([legacyId, userId]) => ({ legacyId, userId, ...collectLegacyInfo(room, legacyId) }))
      .filter((c) => c.present)
      .sort((a, b) => b.votes - a.votes);
    for (const c of candidates) ensureUser({ id: c.userId, name: c.name, color: c.color });

    for (const catVotes of Object.values(room.votes || {})) {
      if (!catVotes) continue;
      for (const [voterId, vote] of Object.entries(catVotes)) {
        const userId = legacyMap.get(voterId);
        if (!userId) continue;
        const existing = catVotes[userId];
        if (!existing || (vote && (vote.updatedAt || 0) > (existing.updatedAt || 0))) catVotes[userId] = vote;
        delete catVotes[voterId];
        changed = true;
      }
    }

    for (const entry of room.voteHistory || []) {
      if (entry && legacyMap.has(entry.voterId)) {
        entry.voterId = legacyMap.get(entry.voterId);
        changed = true;
      }
    }

    if (room.live && legacyMap.has(room.live.ownerVoterId)) {
      room.live.ownerVoterId = legacyMap.get(room.live.ownerVoterId);
      changed = true;
    }

    if (room.voterProfiles) {
      delete room.voterProfiles;
      changed = true;
    }
  }
  return changed;
}

function syncUserSnapshots(rooms, user) {
  if (!user) return [];
  const touched = [];
  for (const [roomId, room] of Object.entries(rooms)) {
    if (!room || typeof room !== 'object') continue;
    let changed = false;
    for (const catVotes of Object.values(room.votes || {})) {
      const v = catVotes && catVotes[user.id];
      if (v && (v.name !== user.name || v.color !== user.color)) {
        v.name = user.name;
        v.color = user.color;
        changed = true;
      }
    }
    for (const entry of room.voteHistory || []) {
      if (entry && entry.voterId === user.id && (entry.name !== user.name || entry.color !== user.color)) {
        entry.name = user.name;
        entry.color = user.color;
        changed = true;
      }
    }
    if (room.live && room.live.controllerId === user.id && room.live.controllerName !== user.name) {
      room.live.controllerName = user.name;
      changed = true;
    }
    for (const cell of room.board || []) {
      if (cell && cell.placedBy && cell.placedBy.id === user.id) {
        const p = cell.placedBy;
        if (p.name !== user.name || p.avatarUrl !== user.avatarUrl || p.color !== user.color) {
          cell.placedBy = { id: user.id, name: user.name, avatarUrl: user.avatarUrl, color: user.color };
          changed = true;
        }
      }
    }
    if (changed) touched.push(roomId);
  }
  return touched;
}

module.exports = { parseLegacyMap, migrateLegacyVoters, syncUserSnapshots };
