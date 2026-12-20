import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Lock, X } from 'lucide-react';
import { PortalCredential, PortalId } from '../types/admission';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  portalId: PortalId;
  credential: PortalCredential;
  collegeName: string;
  onUpdatePassword: (
    portalId: PortalId,
    oldPassword: string,
    newPassword: string
  ) => Promise<void>;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  portalId,
  credential,
  collegeName,
  onUpdatePassword,
}) => {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!oldPassword.trim()) {
      setError('Please enter your current (old) password.');
      return;
    }

    if (newPassword.trim().length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword.trim() !== confirmPassword.trim()) {
      setError('New password and confirmation do not match.');
      return;
    }

    setIsSaving(true);
    try {
      await onUpdatePassword(portalId, oldPassword, newPassword.trim());
      setSuccessMsg(`Password for ${portalId} portal updated and bcrypt-hashed in Supabase.`);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update password.';
      setError(
        msg.includes('Invalid old password')
          ? 'Old password verification failed. Default demo password is Admin@2026.'
          : msg
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-[#1E3A8A]" />
            <div>
              <h2 id="change-password-title" className="text-sm font-semibold text-slate-900">
                Change Portal Password — {portalId}
              </h2>
              <p className="text-xs text-slate-500">{collegeName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Change Password Modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span>Portal Username:</span>
              <span className="font-mono font-semibold text-slate-900">{credential.username}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
              <span>Default Demo Password:</span>
              <span className="font-mono text-slate-600">Admin@2026</span>
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="old-password-input"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Verify Old Password *
            </label>
            <input
              id="old-password-input"
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="Enter current password (e.g. Admin@2026)"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            />
          </div>

          <div>
            <label
              htmlFor="new-password-input"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              New Password *
            </label>
            <input
              id="new-password-input"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-password-input"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Confirm New Password *
            </label>
            <input
              id="confirm-password-input"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white hover:bg-blue-900 disabled:opacity-60"
            >
              <Lock className="h-3.5 w-3.5" />
              {isSaving ? 'Updating...' : 'Verify & Save Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
