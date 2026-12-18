import { connectToMongoDB } from "../../../lib/mongodb";
import { User } from "../model/User";
import { userJobTitle, userLocationIds } from "./userFields";

export async function getUsers() {
    await connectToMongoDB();

    const users = await User.find({ deletedAt: { $exists: false } })
        .select("-password")
        .sort({ createdAt: -1 })
        .lean();

    return users.map((user) => {
        return {
            id: user._id.toString(),
            firstName: user.firstName,
            secondName: user.secondName,
            phone: user.phone,
            email: user.email,
            jobTitle: userJobTitle(user),
            organizationId: user.organizationId?.toString(),
            locationIds: userLocationIds(user),
            groupIds: (user.groupIds ?? []).map(String),
            managerId: user.managerId?.toString(),
            departmentId: user.departmentId?.toString(),
            skills: user.skills,
            status: user.status,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
    });
}
