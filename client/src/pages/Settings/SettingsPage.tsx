import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHisaab } from '../../context/HisaabContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

export const SettingsPage: React.FC = () => {
  const { user, updateUser, logout } = useAuth();
  const { notifications, updateNotifications } = useHisaab();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [upiId, setUpiId] = useState(user?.upiId || '');
  const [bio, setBio] = useState(user?.bio || '');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateUser({
        name: name.trim(),
        email: email.trim(),
        profileImage: avatarUrl.trim() || '',
      });
      showToast('Profile saved', 'Your personal details have been updated.');
    } catch (err) {
      showToast(
        'Update failed',
        err instanceof Error ? err.message : 'Unable to save profile.',
        'error'
      );
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('Password too short', 'Minimum 6 characters required.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Mismatch', 'New passwords do not match.', 'error');
      return;
    }
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated', 'Your security credentials have been saved.');
    } catch (err) {
      showToast(
        'Password update failed',
        err instanceof Error ? err.message : 'Current password is incorrect.',
        'error'
      );
    }
  };

  const handleDeleteAccount = async () => {
    await logout();
    setDeleteOpen(false);
    showToast('Signed out', 'Your session has been closed.', 'info');
    navigate('/');
  };

  return (
    <div className="space-y-10 max-w-4xl">
      <div className="pb-6 border-b border-[#352A28]/15">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold">
          Preferences & Security
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#352A28] mt-1">
          Account Settings
        </h1>
        <p className="text-sm text-[#352A28]/70 mt-1">
          Manage your profile identity, password, notification rules, and ledger
          account.
        </p>
      </div>

      {/* Personal Information */}
      <section className="border border-[#352A28]/18 bg-[#F4EEE5] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-4">
          <Avatar
            name={name || 'User'}
            initials={user?.initials || 'HM'}
            src={avatarUrl}
            size="xl"
          />
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
              Personal Information
            </h2>
            <p className="text-xs text-[#352A28]/65">
              How your squadmates see you across ledgers and receipts.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Profile Image URL
              </label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                UPI ID (For Quick Settlements)
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="name@okaxis"
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 font-ledger text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Short Bio
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit">Save Profile</Button>
          </div>
        </form>
      </section>

      {/* Change Password */}
      <section className="border border-[#352A28]/18 bg-[#F4EEE5] p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
            Change Password
          </h2>
          <p className="text-xs text-[#352A28]/65">
            Keep your HISAAB account secure.
          </p>
        </div>

        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="password"
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
          />
          <input
            type="password"
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
          />
          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
          />
          <div className="sm:col-span-3 flex justify-end">
            <Button type="submit" variant="secondary">
              Update Password
            </Button>
          </div>
        </form>
      </section>

      {/* Notification Preferences */}
      <section className="border border-[#352A28]/18 bg-[#E6D5BE]/35 p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
            Notification Preferences
          </h2>
          <p className="text-xs text-[#352A28]/65">
            Choose which ledger events notify you.
          </p>
        </div>

        <div className="space-y-3">
          {(
            [
              {
                key: 'expenseAdded',
                label: 'New expense added in my squads',
                desc: 'Get notified whenever a squadmate logs a shared bill.',
              },
              {
                key: 'settlementReminders',
                label: 'Settlement reminders & confirmations',
                desc: 'Alerts when someone records or completes a settlement with you.',
              },
              {
                key: 'squadInvites',
                label: 'Squad invitations',
                desc: 'Receive invites when friends add you to a new trip or group.',
              },
              {
                key: 'weeklyDigest',
                label: 'Weekly editorial ledger summary',
                desc: 'A calm Sunday digest of your net balances.',
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-4 p-4 bg-[#F4EEE5] border border-[#352A28]/12 cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-[#352A28]">{item.label}</p>
                <p className="text-xs text-[#352A28]/65 mt-0.5">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={notifications[item.key]}
                onChange={(e) => {
                  updateNotifications({ [item.key]: e.target.checked });
                  showToast('Preference updated', item.label, 'info');
                }}
                className="mt-1 w-4 h-4 accent-[#702C43]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Account Management & Danger Zone */}
      <section className="border border-[#702C43]/30 bg-[#F4EEE5] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5 text-[#702C43]">
          <ShieldAlert className="w-5 h-5" />
          <h2 className="font-editorial text-2xl font-semibold">
            Account Management
          </h2>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#702C43]">Sign Out & Close Session</p>
            <p className="text-xs text-[#352A28]/65">
              End your current authenticated session on this device.
            </p>
          </div>
          <Button variant="clay" onClick={() => setDeleteOpen(true)}>
            Close Session
          </Button>
        </div>
      </section>

      <Modal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete HISAAB Account"
        subtitle="This action cannot be undone."
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#352A28]/80">
            Are you sure you want to permanently delete your account? Make sure all
            squad balances are settled first.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Keep Account
            </Button>
            <Button variant="clay" onClick={handleDeleteAccount}>
              Confirm Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
