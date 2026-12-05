import React, { useState } from 'react';
import { Check, Copy, Plus, Share2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import type { Squad, SquadThemeVariant } from '../../types';
import { useHisaab } from '../../context/HisaabContext';
import { useToast } from '../../context/ToastContext';

const PRESET_COVERS = [
  {
    label: 'Coastal Villa',
    url: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Supper Table',
    url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Mountain Pass',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Modern Flat',
    url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
  },
];

const THEME_OPTIONS: { value: SquadThemeVariant; label: string; swatch: string }[] = [
  { value: 'burgundy', label: 'Deep Burgundy', swatch: '#702C43' },
  { value: 'champagne', label: 'Champagne', swatch: '#E6D5BE' },
  { value: 'clay', label: 'Muted Clay', swatch: '#B8755A' },
  { value: 'rose', label: 'Dusty Rose', swatch: '#C58F91' },
  { value: 'espresso', label: 'Espresso', swatch: '#352A28' },
];

interface CreateSquadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (squad: Squad) => void;
}

export const CreateSquadModal: React.FC<CreateSquadModalProps> = ({
  isOpen,
  onClose,
  onCreated,
}) => {
  const { createSquad } = useHisaab();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState(PRESET_COVERS[0].url);
  const [themeVariant, setThemeVariant] = useState<SquadThemeVariant>('burgundy');
  const [memberEmails, setMemberEmails] = useState('');
  const [createdSquad, setCreatedSquad] = useState<Squad | null>(null);
  const [pendingInvites, setPendingInvites] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetAndClose = () => {
    setName('');
    setDescription('');
    setMemberEmails('');
    setCreatedSquad(null);
    setPendingInvites([]);
    setCopied(false);
    onClose();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Squad name required', 'Give your squad a memorable name.', 'error');
      return;
    }
    const emails = memberEmails
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setIsSubmitting(true);
    try {
      const res = await createSquad({
        name: name.trim(),
        description:
          description.trim() || 'Shared expenses and good times, neatly tracked.',
        coverImage: coverImage.trim() || undefined,
        initialMemberEmails: emails,
      });
      setCreatedSquad(res.squad);
      setPendingInvites(res.pendingInvites || []);
      showToast('Squad created', `${res.squad.name} is ready for expenses.`);
      onCreated?.(res.squad);
    } catch (err) {
      showToast(
        'Failed to create squad',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (!createdSquad) return;
    navigator.clipboard?.writeText(createdSquad.inviteCode);
    setCopied(true);
    showToast('Invite code copied', createdSquad.inviteCode);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!createdSquad) return;
    const text = `Join my HISAAB squad "${createdSquad.name}" using invite code: ${createdSquad.inviteCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: createdSquad.name, text });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    navigator.clipboard?.writeText(text);
    showToast('Invitation copied', 'Ready to paste into WhatsApp or Messages.');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetAndClose}
      title={createdSquad ? 'Squad Ready' : 'Create a New Squad'}
      subtitle={
        createdSquad
          ? 'Share this invitation code with your friends to bring them into the ledger.'
          : 'Set up a shared space for a trip, flat, or regular dinner crew.'
      }
    >
      {createdSquad ? (
        <div className="space-y-6">
          <div className="bg-[#E6D5BE]/55 border border-[#352A28]/20 p-6 text-center space-y-3">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold">
              Unique Invitation Code
            </p>
            <p className="font-ledger text-2xl sm:text-3xl font-semibold tracking-[0.14em] text-[#352A28]">
              {createdSquad.inviteCode}
            </p>
            <p className="text-xs text-[#352A28]/70">
              {createdSquad.name} · {createdSquad.members.length} active member(s)
            </p>
            {pendingInvites.length > 0 && (
              <p className="text-[11px] text-[#702C43]">
                Not registered yet: {pendingInvites.join(', ')}. Share the invite code above!
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={handleCopyCode}
              leftIcon={copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              className="flex-1"
            >
              {copied ? 'Copied' : 'Copy Code'}
            </Button>
            <Button
              variant="secondary"
              onClick={handleShare}
              leftIcon={<Share2 className="w-4 h-4" />}
              className="flex-1"
            >
              Share Invite
            </Button>
          </div>

          <div className="pt-2 border-t border-[#352A28]/12 flex justify-end">
            <Button onClick={resetAndClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Squad Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Coorg Coffee Estate Weekend"
              className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Homestay, estate walks, and filter coffee stops."
              className="w-full px-3.5 py-2 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Editorial Cover Image (Optional)
            </label>
            <div className="grid grid-cols-4 gap-2 mb-2">
              {PRESET_COVERS.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setCoverImage(c.url)}
                  className={`relative aspect-[4/3] overflow-hidden border transition-all cursor-pointer ${
                    coverImage === c.url
                      ? 'border-[#702C43] ring-2 ring-[#702C43]/30'
                      : 'border-[#352A28]/20 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={c.url} alt={c.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <input
              type="url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="Or paste custom image URL"
              className="w-full px-3 py-2 bg-[#F4EEE5] border border-[#352A28]/20 text-xs text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Squad Visual Identity
            </label>
            <div className="flex flex-wrap gap-2">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setThemeVariant(t.value)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                    themeVariant === t.value
                      ? 'border-[#352A28] bg-[#E6D5BE]/70 font-semibold'
                      : 'border-[#352A28]/15 bg-[#F4EEE5] hover:bg-[#E6D5BE]/30'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-[#352A28]/20"
                    style={{ backgroundColor: t.swatch }}
                  />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Initial Members (Registered emails, comma-separated)
            </label>
            <input
              type="text"
              value={memberEmails}
              onChange={(e) => setMemberEmails(e.target.value)}
              placeholder="ananya@studio.in, kabir@malhotra.co"
              className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>

          <div className="pt-3 border-t border-[#352A28]/12 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={resetAndClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Create Squad
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

interface JoinSquadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoined?: (squad: Squad) => void;
}

export const JoinSquadModal: React.FC<JoinSquadModalProps> = ({
  isOpen,
  onClose,
  onJoined,
}) => {
  const { joinSquadByCode } = useHisaab();
  const { showToast } = useToast();

  const [code, setCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const res = await joinSquadByCode(code.trim());
      if (res.success && res.squad) {
        showToast('Joined Squad', res.message);
        onJoined?.(res.squad);
        setCode('');
        onClose();
      } else {
        setErrorMsg(res.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Join an Existing Squad"
      subtitle="Enter the invitation code shared by your squad owner or admin."
      maxWidth="sm"
    >
      <form onSubmit={handleJoin} className="space-y-4">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
            Invitation Code
          </label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. HISAAB-X7K92P"
            className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 font-ledger text-sm uppercase tracking-widest text-[#352A28] focus:outline-none focus:border-[#702C43]"
          />
        </div>
        {errorMsg && (
          <p className="text-xs text-[#702C43] bg-[#702C43]/10 border border-[#702C43]/25 px-3 py-2">
            {errorMsg}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Join Squad
          </Button>
        </div>
      </form>
    </Modal>
  );
};
