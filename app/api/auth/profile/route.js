import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import { ApiError, assertSameOrigin, ok, parseJson, parseWith, route } from "@/lib/api";
import { profileSchema } from "@/lib/validations/auth";
import { publicUser } from "@/lib/serialize";
import User from "@/models/User";

export const PATCH = route(async (request) => {
  assertSameOrigin(request);
  const session = await requireUser();
  const body = await parseJson(request);
  const data = await parseWith(profileSchema, body);

  await connectDB();
  const user = await User.findById(session.id);
  if (!user) throw new ApiError(404, "Account not found.");

  user.fullName = data.fullName;
  user.phone = data.phone;
  user.profileImage = data.profileImage || "";
  user.address = { ...(user.address?.toObject?.() || user.address || {}), ...data.address };
  user.preferences = {
    ...(user.preferences?.toObject?.() || user.preferences || {}),
    ...data.preferences,
  };

  await user.save();

  return ok({ user: publicUser(user) });
});
