export function publicUser(user) {
  if (!user) return null;
  const source = user.toObject ? user.toObject() : user;
  return {
    id: String(source._id || source.id),
    fullName: source.fullName,
    email: source.email,
    phone: source.phone || "",
    role: source.role,
    address: source.address || {},
    profileImage: source.profileImage || "",
    isActive: source.isActive,
    mustChangePassword: Boolean(source.mustChangePassword),
    preferences: source.preferences || {},
    createdAt: source.createdAt,
    lastLoginAt: source.lastLoginAt || null,
  };
}

export function publicSettingsDoc(settings) {
  return {
    ...settings,
    _id: settings._id ? String(settings._id) : undefined,
  };
}
