export function isAdminRole(roles: string[] = []) {
  return roles.includes("platform-admin");
}

export function canEditProfile(actorId: string, targetId: string, roles: string[] = []) {
  return actorId === targetId || isAdminRole(roles);
}
