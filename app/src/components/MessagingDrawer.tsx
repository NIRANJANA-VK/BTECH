import React, { useState } from 'react';
import { CheckCheck, MessageSquare, Send, X } from 'lucide-react';
import {
  ALL_PORTALS,
  AdminMessage,
  PortalId,
} from '../types/admission';

interface MessagingDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activePortal: PortalId;
  collegeName: string;
  messages: AdminMessage[];
  onSendMessage: (
    senderPortal: PortalId,
    recipientPortal: PortalId | 'ALL',
    subject: string,
    body: string,
    priority: 'Normal' | 'Urgent'
  ) => void;
  onMarkAllReadForPortal: (portal: PortalId) => void;
}

export const MessagingDrawer: React.FC<MessagingDrawerProps> = ({
  isOpen,
  onClose,
  activePortal,
  collegeName,
  messages,
  onSendMessage,
  onMarkAllReadForPortal,
}) => {
  const [recipient, setRecipient] = useState<PortalId | 'ALL'>(
    activePortal === 'DASHBOARD' ? 'ALL' : 'DASHBOARD'
  );
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [filterScope, setFilterScope] = useState<'RELEVANT' | 'ALL'>('ALL');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const visibleMessages = messages.filter((m) => {
    if (filterScope === 'ALL') return true;
    return (
      m.recipientPortal === 'ALL' ||
      m.recipientPortal === activePortal ||
      m.senderPortal === activePortal
    );
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) {
      setError('Both Subject and Message Body are required.');
      return;
    }
    onSendMessage(activePortal, recipient, subject.trim(), body.trim(), priority);
    setSubject('');
    setBody('');
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="messaging-drawer-title"
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="h-5 w-5 text-[#1E3A8A]" />
            <div>
              <h2 id="messaging-drawer-title" className="font-display text-sm font-semibold text-slate-900">
                Internal Admin Communication Channel
              </h2>
              <p className="text-xs text-slate-500">
                Logged in as <strong className="font-mono text-slate-800">{activePortal}</strong> · {collegeName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onMarkAllReadForPortal(activePortal)}
              className="flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <CheckCheck className="h-3.5 w-3.5 text-emerald-700" />
              <span>Mark All Read</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Messaging Channel"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterScope('ALL')}
              className={`rounded px-2.5 py-1 font-medium ${
                filterScope === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Institution Messages ({messages.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterScope('RELEVANT')}
              className={`rounded px-2.5 py-1 font-medium ${
                filterScope === 'RELEVANT'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              For {activePortal} Only
            </button>
          </div>
          <span className="font-mono text-[11px] text-slate-400">Realtime Channel Ready</span>
        </div>

        {/* Message Feed */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-6">
          {visibleMessages.length === 0 ? (
            <div className="rounded-md border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              No messages in this channel yet. Send a direct message or broadcast announcement below.
            </div>
          ) : (
            visibleMessages.map((msg) => {
              const isUnread =
                (msg.recipientPortal === 'ALL' || msg.recipientPortal === activePortal) &&
                !msg.readBy.includes(activePortal);
              return (
                <div
                  key={msg.id}
                  className={`rounded-lg border p-4 transition-colors ${
                    isUnread
                      ? 'border-[#1E3A8A] bg-blue-50/30'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-[#1E3A8A]">
                        {msg.senderPortal}
                      </span>
                      <span className="text-slate-400">→</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {msg.recipientPortal === 'ALL'
                          ? 'ALL PORTALS (Broadcast)'
                          : msg.recipientPortal}
                      </span>
                      {msg.priority === 'Urgent' && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="font-semibold text-red-600">Urgent</span>
                        </>
                      )}
                      {isUnread && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="font-semibold text-[#1E3A8A]">Unread</span>
                        </>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-display text-xs font-bold text-slate-900">
                    {msg.subject}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{msg.body}</p>
                </div>
              );
            })
          )}
        </div>

        {/* Compose Form */}
        <form
          onSubmit={handleSend}
          className="space-y-3 border-t border-slate-200 bg-white p-5"
        >
          {error && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Send To Portal
              </label>
              <select
                value={recipient}
                onChange={(e) => setRecipient(e.target.value as PortalId | 'ALL')}
                aria-label="Recipient Portal"
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
              >
                <option value="ALL">ALL Portals (Broadcast Announcement)</option>
                {ALL_PORTALS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.roleDescription}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Message Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'Normal' | 'Urgent')}
                aria-label="Message Priority"
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
              >
                <option value="Normal">Normal Priority</option>
                <option value="Urgent">Urgent Directive</option>
              </select>
            </div>
          </div>

          <div>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (e.g., Verify CSE Waiting List KEAM Ranks)"
              aria-label="Message Subject"
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            />
          </div>

          <div className="flex gap-2">
            <textarea
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={`Write message from ${activePortal}...`}
              aria-label="Message Body"
              className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-hidden"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 self-end rounded-md bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900 whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
