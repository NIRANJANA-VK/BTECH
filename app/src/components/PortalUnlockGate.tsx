import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, Unlock } from 'lucide-react';
import { ALL_PORTALS, PortalCredential, PortalId } from '../types/admission';

interface PortalUnlockGateProps {
  portalId: PortalId;
  credential: PortalCredential;
  collegeName: string;
  onVerifyCredentials: (
    portalId: PortalId,
    username: string,
    password: string
  ) => Promise<boolean>;
  onUnlockSuccess: (portalId: PortalId) => void;
  onUnlockAllForDemo: () => void;
}

export const PortalUnlockGate: React.FC<PortalUnlockGateProps> = ({
  portalId,
  credential,
  collegeName,
  onVerifyCredentials,
  onUnlockSuccess,
  onUnlockAllForDemo,
}) => {
  const [username, setUsername] = useState(credential.username);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Keep username synced when user switches between EC, EEE, MECH, CE, CSE, CSDS, CSBS, ADMISSION, DASHBOARD
  useEffect(() => {
    setUsername(credential.username);
    setPassword('');
    setError('');
  }, [portalId, credential.username]);

  const portalMeta = ALL_PORTALS.find((p) => p.id === portalId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (username.trim().toLowerCase() !== credential.username.toLowerCase()) {
      setError(`Invalid username for ${portalId} portal. Expected "${credential.username}".`);
      return;
    }

    setIsVerifying(true);
    try {
      const ok = await onVerifyCredentials(portalId, username.trim(), password);
      if (!ok) {
        setError('Invalid portal password. Default password is Admin@2026.');
        return;
      }
      onUnlockSuccess(portalId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify credentials with Supabase.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="mx-auto my-6 max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
      <div className="mb-4 flex items-center gap-3 border-b border-slate-200 pb-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-[#1E3A8A]">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            {portalId} Admin Portal Login Required
          </h2>
          <p className="text-xs text-slate-500">
            {portalMeta?.roleDescription} · {collegeName}
          </p>
        </div>
      </div>

      <div className="mb-4 rounded-md border border-blue-200 bg-blue-50/50 px-3.5 py-2.5 text-xs text-slate-700">
        Only the authenticated <strong className="font-mono text-[#1E3A8A]">{portalId}</strong>{' '}
        Admin can enter or modify academic data (WhatsApp No, Board, Physics, Chemistry, Maths, Plus
        Two %, KEAM Score, KEAM Rank, and Remarks) in this portal.
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="portal-unlock-username"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            {portalId} Admin Username *
          </label>
          <input
            id="portal-unlock-username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
          />
        </div>

        <div>
          <label
            htmlFor="portal-unlock-password"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            {portalId} Admin Password *
          </label>
          <input
            id="portal-unlock-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password (default: Admin@2026)"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
          />
        </div>

        <button
          type="submit"
          disabled={isVerifying}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
        >
          <Unlock className="h-4 w-4" />
          {isVerifying ? `Verifying ${portalId} Credentials...` : `Login to ${portalId} Admin Portal`}
        </button>
      </form>

      <div className="mt-5 border-t border-slate-200 pt-4">
        <div className="mb-2.5 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <KeyRound className="h-3.5 w-3.5 text-slate-400" />
            Default Credentials for {portalId}:
          </span>
          <span className="font-mono font-semibold text-slate-800">
            {credential.username} / Admin@2026
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setUsername(credential.username);
              setPassword('Admin@2026');
              onUnlockSuccess(portalId);
            }}
            className="flex-1 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            One-Click Login as {credential.username}
          </button>
          <button
            type="button"
            onClick={onUnlockAllForDemo}
            className="flex items-center justify-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-medium text-[#1E3A8A] hover:bg-blue-100/70"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Unlock All 9 Portals
          </button>
        </div>
      </div>
    </div>
  );
};
