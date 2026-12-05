"use client";

import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import { thrownFields } from "@/lib/errors";
import { AdminTableSkeleton, AdminCardListSkeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { getUsers, updateUserRole, updateUserStatus } from "@/app/actions/admin";
import type { AdminUser, UserRole } from "@/types/api";

export const dynamic = "force-dynamic";

const roleLabel = (role: string) =>
  role === "MODERATOR" ? "Moderator" : role === "ADMIN" ? "Admin" : "Customer";
const roleBadgeClass = (role: string) =>
  role === "ADMIN"
    ? "bg-amber-50 text-amber-700 border border-amber-200"
    : role === "MODERATOR"
      ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
      : "bg-blue-50 text-blue-700 border border-blue-200";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "ADMIN" | "MODERATOR" | "USER">("all");
  const [error, setError] = useState("");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function fetchUsers() {
      setLoading(true);
      setError("");
      try {
        const response = await answered(
          getUsers({
            page: 1,
            limit: 100,
            role: roleFilter === "all" ? undefined : roleFilter,
          }),
          LOAD_NO_ANSWER,
        );
        if (response.success && response.data) {
          setUsers(response.data.users);
        } else {
          setError(response.message || "Failed to load users");
          setUsers([]);
        }
      } catch (error) {
        console.error("Failed to fetch users:", error);
        setError(thrownFields(error).message || "An error occurred while loading users");
        setUsers([]);
      } finally {
        setLoading(false);
      }
    }
    fetchUsers();
  }, [roleFilter]);

  const filteredUsers = users.filter(
    (u) =>
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <h1 className="font-heading text-xl sm:text-2xl text-ibd-dark mb-1 sm:mb-2">
          User Management
        </h1>
        <p className="font-body text-xs sm:text-sm text-gray-500">
          Manage user accounts, roles, and permissions
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <div className="relative flex-1">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl font-body text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setRoleFilter("all")}
              disabled={loading}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                roleFilter === "all"
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              All Users
            </button>
            <button
              onClick={() => setRoleFilter("ADMIN")}
              disabled={loading}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                roleFilter === "ADMIN"
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Admins
            </button>
            <button
              onClick={() => setRoleFilter("MODERATOR")}
              disabled={loading}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                roleFilter === "MODERATOR"
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Moderators
            </button>
            <button
              onClick={() => setRoleFilter("USER")}
              disabled={loading}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                roleFilter === "USER"
                  ? "bg-ibd-navy text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Users
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-red-500 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
            <div>
              <p className="font-body font-bold text-sm text-red-700">Error Loading Users</p>
              <p className="font-body text-xs sm:text-sm text-red-600 mt-0.5">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Users - Desktop Table View */}
      <div className="hidden md:block bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <AdminTableSkeleton label="Loading users" rows={8} columns={5} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {["Name", "Email", "Role", "Status", "Verified", "Joined", "Actions"].map(
                      (h) => (
                        <th
                          key={h}
                          className="px-4 py-3 text-left font-body font-bold text-xs uppercase tracking-widest text-gray-400"
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-4 py-3 font-body font-bold text-sm text-ibd-dark">
                        {user.fullName}
                      </td>
                      <td className="px-4 py-3 font-body text-sm text-gray-500">{user.email}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block font-body font-bold text-xs px-2.5 py-1 rounded-full ${roleBadgeClass(
                            user.role,
                          )}`}
                        >
                          {roleLabel(user.role)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block font-body font-bold text-xs px-2.5 py-1 rounded-full ${
                            user.isActive
                              ? "bg-green-50 text-green-700 border border-green-200"
                              : "bg-red-50 text-red-600 border border-red-200"
                          }`}
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {user.emailVerified ? (
                          <span className="text-green-600">✓</span>
                        ) : (
                          <span className="text-gray-300">✗</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-body text-sm text-gray-500">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setSelectedUser(user)}
                          aria-label={`Edit ${user.fullName}`}
                          className="inline-flex min-h-9 items-center rounded-lg px-3 font-body text-sm font-semibold text-ibd-navy hover:bg-ibd-cream"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredUsers.length === 0 && (
                <div className="py-12 text-center">
                  <p className="font-body text-sm text-gray-400">No users found.</p>
                </div>
              )}
            </div>
            <div className="px-4 py-3 border-t border-gray-100">
              <p className="font-body text-xs text-gray-400">
                {filteredUsers.length} of {users.length} users
              </p>
            </div>
          </>
        )}
      </div>

      {/* Users - Mobile Card View */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <AdminCardListSkeleton label="Loading users" rows={4} />
        ) : filteredUsers.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
            <p className="font-body text-sm text-gray-400">No users found.</p>
          </div>
        ) : (
          <>
            {filteredUsers.map((user) => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl border border-gray-100 shadow-sm p-4"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-body font-bold text-sm text-ibd-dark truncate">
                      {user.fullName}
                    </p>
                    <p className="font-body text-xs text-gray-400 truncate">{user.email}</p>
                  </div>
                  {user.emailVerified && <span className="text-green-600 shrink-0 ml-2">✓</span>}
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <span
                    className={`inline-block font-body font-bold text-xs px-2 py-0.5 rounded-full ${roleBadgeClass(
                      user.role,
                    )}`}
                  >
                    {roleLabel(user.role)}
                  </span>
                  <span
                    className={`inline-block font-body font-bold text-xs px-2 py-0.5 rounded-full ${
                      user.isActive
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-red-50 text-red-600 border border-red-200"
                    }`}
                  >
                    {user.isActive ? "Active" : "Inactive"}
                  </span>
                  <span className="font-body text-xs text-gray-400 ml-auto">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedUser(user)}
                  className="w-full bg-ibd-navy text-white font-body font-bold text-xs px-4 py-2 rounded-lg hover:bg-ibd-dark transition-colors"
                >
                  Edit User
                </button>
              </motion.div>
            ))}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
              <p className="font-body text-xs text-gray-400 text-center">
                {filteredUsers.length} of {users.length} users
              </p>
            </div>
          </>
        )}
      </div>

      {/* Edit User Modal */}
      <AnimatePresence>
        {selectedUser && (
          <EditUserModal
            user={selectedUser}
            onClose={() => setSelectedUser(null)}
            onUpdate={async (userId, updates) => {
              setUpdating(true);
              try {
                let success = true;

                // Update role if changed
                if (updates.role && updates.role !== selectedUser.role) {
                  const response = await updateUserRole(userId, updates.role);
                  success = success && response.success;
                }

                // Update status if changed
                if (updates.isActive !== undefined && updates.isActive !== selectedUser.isActive) {
                  const response = await updateUserStatus(userId, updates.isActive);
                  success = success && response.success;
                }

                if (success) {
                  // Update the user in the list
                  setUsers(users.map((u) => (u.id === userId ? { ...u, ...updates } : u)));
                  setSelectedUser({ ...selectedUser, ...updates });
                }
              } catch (error) {
                console.error("Failed to update user:", error);
              } finally {
                setUpdating(false);
              }
            }}
            updating={updating}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Edit User Modal Component
function EditUserModal({
  user,
  onClose,
  onUpdate,
  updating,
}: {
  user: AdminUser;
  onClose: () => void;
  onUpdate: (userId: string, updates: { role?: UserRole; isActive?: boolean }) => Promise<void>;
  updating: boolean;
}) {
  const [selectedRole, setSelectedRole] = useState(user.role);
  const [selectedStatus, setSelectedStatus] = useState(user.isActive);

  const hasChanges = selectedRole !== user.role || selectedStatus !== user.isActive;

  const handleSave = async () => {
    if (hasChanges) {
      const updates: { role?: UserRole; isActive?: boolean } = {};
      if (selectedRole !== user.role) updates.role = selectedRole;
      if (selectedStatus !== user.isActive) updates.isActive = selectedStatus;
      await onUpdate(user.id, updates);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 z-50"
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-none sm:rounded-2xl shadow-2xl max-w-lg w-full h-full sm:h-auto overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-100 p-4 sm:p-6 flex items-center justify-between z-10">
            <div>
              <h2 className="font-heading text-lg sm:text-xl text-ibd-dark">Edit User</h2>
              <p className="font-body text-xs text-gray-400 mt-1">
                Manage user role and account status
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1"
            >
              <svg
                className="w-5 h-5 sm:w-6 sm:h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
            {/* User Info */}
            <div className="bg-gray-50 rounded-xl p-3 sm:p-4">
              <p className="font-body font-bold text-sm text-ibd-dark">{user.fullName}</p>
              <p className="font-body text-xs text-gray-500 mt-1 break-all">{user.email}</p>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-3">
                <span className="font-body text-xs text-gray-400">Joined:</span>
                <span className="font-body text-xs text-gray-600">
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
                {user.emailVerified && (
                  <span className="inline-flex items-center gap-1 font-body text-xs text-green-600">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Verified
                  </span>
                )}
              </div>
            </div>

            {/* Role Selection */}
            <div>
              <h3 className="font-body font-bold text-xs sm:text-sm uppercase tracking-widest text-gray-400 mb-2 sm:mb-3">
                User Role
              </h3>
              <div className="flex gap-2 sm:gap-3">
                <button
                  onClick={() => setSelectedRole("USER")}
                  disabled={updating}
                  className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                    selectedRole === "USER"
                      ? "bg-blue-500 text-white border-2 border-blue-600"
                      : "bg-gray-100 text-gray-600 border-2 border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                    <span>User</span>
                  </div>
                </button>
                <button
                  onClick={() => setSelectedRole("MODERATOR")}
                  disabled={updating}
                  className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                    selectedRole === "MODERATOR"
                      ? "bg-ibd-navy text-white border-2 border-ibd-dark"
                      : "bg-gray-100 text-gray-600 border-2 border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>
                    <span>Moderator</span>
                  </div>
                </button>
                <button
                  onClick={() => setSelectedRole("ADMIN")}
                  disabled={updating}
                  className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                    selectedRole === "ADMIN"
                      ? "bg-amber-500 text-white border-2 border-amber-600"
                      : "bg-gray-100 text-gray-600 border-2 border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                      />
                    </svg>
                    <span>Admin</span>
                  </div>
                </button>
              </div>
              <p className="font-body mt-2 text-xs leading-snug text-gray-500">
                {selectedRole === "MODERATOR"
                  ? "A moderator can see the dashboard, handle orders, verify bank-transfer payments and mark gift wraps. They cannot change products, prices, users, shipping, promo codes, features or refunds."
                  : selectedRole === "ADMIN"
                    ? "An admin can do everything, including managing users and shop settings."
                    : "A customer has no access to the admin area."}
              </p>
            </div>

            {/* Status Selection */}
            <div>
              <h3 className="font-body font-bold text-xs sm:text-sm uppercase tracking-widest text-gray-400 mb-2 sm:mb-3">
                Account Status
              </h3>
              <div className="flex gap-2 sm:gap-3">
                <button
                  onClick={() => setSelectedStatus(true)}
                  disabled={updating}
                  className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                    selectedStatus
                      ? "bg-green-500 text-white border-2 border-green-600"
                      : "bg-gray-100 text-gray-600 border-2 border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span>Active</span>
                  </div>
                </button>
                <button
                  onClick={() => setSelectedStatus(false)}
                  disabled={updating}
                  className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl font-body font-bold text-xs sm:text-sm transition-all disabled:opacity-50 ${
                    !selectedStatus
                      ? "bg-red-500 text-white border-2 border-red-600"
                      : "bg-gray-100 text-gray-600 border-2 border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                      />
                    </svg>
                    <span>Inactive</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 sm:gap-3 pt-2">
              <button
                onClick={onClose}
                disabled={updating}
                className="flex-1 bg-gray-100 text-gray-600 font-body font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!hasChanges || updating}
                className="flex-1 bg-ibd-navy text-white font-body font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updating ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
