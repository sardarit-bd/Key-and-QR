'use client';

import { useState, useEffect } from 'react';
import { Gift, User, Mail, MessageSquare, CheckCircle2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { adminQuotesService } from '@/services/dashboard-service/admin-quotes.service';
import api from '@/lib/api';

const INITIAL_FORM = {
  userId: '',
  giftSenderName: '',
  senderEmail: '',
  recipientName: '',
  recipientEmail: '',
  text: '',
  adminNote: '',
};

export default function CreateManualGiftModal({ open, onOpenChange, onCreated }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [step, setStep] = useState('form'); // 'form' | 'review'
  const [submitting, setSubmitting] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');

  useEffect(() => {
    if (!open) {
      setForm(INITIAL_FORM);
      setStep('form');
      setCustomerSearch('');
      return;
    }
    api
      .get('/admin/users', { params: { limit: 30 } })
      .then((res) => {
        const list = res?.data?.data || [];
        setCustomers(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        setCustomers([]);
      });
  }, [open]);

  const filteredCustomers = customerSearch.trim()
    ? customers.filter((c) => {
        const q = customerSearch.toLowerCase();
        return (
          String(c.name || '').toLowerCase().includes(q) ||
          String(c.email || '').toLowerCase().includes(q)
        );
      })
    : customers;

  const handleSelectCustomer = (customerId) => {
    if (!customerId) {
      setForm((prev) => ({ ...prev, userId: '' }));
      return;
    }
    const found = customers.find((c) => c._id === customerId);
    setForm((prev) => ({
      ...prev,
      userId: customerId,
      giftSenderName: found?.name || prev.giftSenderName,
      senderEmail: found?.email || prev.senderEmail,
    }));
  };

  const validateForm = () => {
    if (!form.giftSenderName.trim()) {
      toast.error('Sender name is required.');
      return false;
    }
    if (!form.recipientName.trim()) {
      toast.error('Recipient name is required.');
      return false;
    }
    if (!form.text.trim()) {
      toast.error('Gift message is required.');
      return false;
    }
    if (form.text.trim().length > 500) {
      toast.error('Gift message cannot exceed 500 characters.');
      return false;
    }
    return true;
  };

  const handleProceedToReview = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setStep('review');
  };

  const handleSubmit = async () => {
    if (!validateForm() || submitting) return;
    setSubmitting(true);
    try {
      await adminQuotesService.createManualGift({
        text: form.text.trim(),
        giftSenderName: form.giftSenderName.trim(),
        senderEmail: form.senderEmail.trim() || null,
        recipientName: form.recipientName.trim(),
        recipientEmail: form.recipientEmail.trim() || null,
        userId: form.userId || null,
        adminNote: form.adminNote.trim() || null,
      });
      toast.success('Manual gift message created and submitted for review.');
      onOpenChange(false);
      onCreated?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create manual gift message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-24px)] sm:max-w-xl max-h-[90vh] overflow-y-auto bg-card border-border rounded-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold text-foreground">
            <Gift className="h-5 w-5 text-primary" />
            <span>{step === 'review' ? 'Review Manual Gift Message' : 'Create Gift Message'}</span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-foreground-secondary">
            {step === 'review'
              ? 'Verify all details before saving. This gift will enter the standard approval queue without creating a fake order.'
              : 'Create a standalone gift message arranged outside the website. No order ID is required.'}
          </DialogDescription>
        </DialogHeader>

        {step === 'form' ? (
          <form onSubmit={handleProceedToReview} className="space-y-4 py-1">
            {/* Optional Existing Customer Link */}
            {customers.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-border/70 bg-muted/20 p-3">
                <label className="text-xs font-semibold text-foreground block">
                  Link Existing Customer (Optional)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Filter customers by name or email..."
                    className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <select
                    value={form.userId}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">— External / No linked account —</option>
                    {filteredCustomers.slice(0, 25).map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name || c.email} ({c.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Sender Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Sender Name *</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={form.giftSenderName}
                  onChange={(e) => setForm((p) => ({ ...p, giftSenderName: e.target.value }))}
                  placeholder="e.g. Sarah Johnson"
                  className="h-9.5 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Sender Email (Optional)</span>
                </label>
                <input
                  type="email"
                  maxLength={200}
                  value={form.senderEmail}
                  onChange={(e) => setForm((p) => ({ ...p, senderEmail: e.target.value }))}
                  placeholder="sarah@example.com"
                  className="h-9.5 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {/* Recipient Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Recipient Name *</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={form.recipientName}
                  onChange={(e) => setForm((p) => ({ ...p, recipientName: e.target.value }))}
                  placeholder="e.g. Alex Rivera"
                  className="h-9.5 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Recipient Email (Optional)</span>
                </label>
                <input
                  type="email"
                  maxLength={200}
                  value={form.recipientEmail}
                  onChange={(e) => setForm((p) => ({ ...p, recipientEmail: e.target.value }))}
                  placeholder="alex@example.com"
                  className="h-9.5 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {/* Gift Message */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Gift Message / Dedication *</span>
                </label>
                <span className="text-[11px] text-muted-foreground">
                  {form.text.length}/500
                </span>
              </div>
              <Textarea
                required
                rows={4}
                maxLength={500}
                value={form.text}
                onChange={(e) => setForm((p) => ({ ...p, text: e.target.value }))}
                placeholder="Write the personal gift message or dedication..."
                className="resize-none bg-background text-sm"
              />
            </div>

            {/* Internal Admin Note */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground block">
                Internal Admin Note (Optional)
              </label>
              <input
                type="text"
                maxLength={500}
                value={form.adminNote}
                onChange={(e) => setForm((p) => ({ ...p, adminNote: e.target.value }))}
                placeholder="e.g. Requested via phone / WhatsApp"
                className="h-9.5 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" className="cursor-pointer">
                Review Gift Message
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="space-y-4 py-1">
            <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-violet-600 dark:text-violet-300">
                  Manual Gift (No Order)
                </span>
                <span className="inline-flex items-center rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  Enters Pending Review
                </span>
              </div>

              <blockquote className="text-sm sm:text-base font-medium text-foreground italic leading-relaxed border-l-2 border-primary/50 pl-3">
                &ldquo;{form.text.trim()}&rdquo;
              </blockquote>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/60 text-xs">
                <div>
                  <span className="text-foreground-secondary block">Sender</span>
                  <span className="font-semibold text-foreground">{form.giftSenderName.trim()}</span>
                  {form.senderEmail.trim() && (
                    <span className="block text-foreground-secondary">{form.senderEmail.trim()}</span>
                  )}
                </div>
                <div>
                  <span className="text-foreground-secondary block">Recipient</span>
                  <span className="font-semibold text-foreground">{form.recipientName.trim()}</span>
                  {form.recipientEmail.trim() && (
                    <span className="block text-foreground-secondary">{form.recipientEmail.trim()}</span>
                  )}
                </div>
              </div>

              {form.adminNote.trim() && (
                <div className="pt-2 border-t border-border/60 text-xs">
                  <span className="text-foreground-secondary block">Admin Note</span>
                  <span className="text-foreground">{form.adminNote.trim()}</span>
                </div>
              )}
            </div>

            <DialogFooter className="pt-1 gap-2 sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep('form')}
                disabled={submitting}
                className="gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Edit
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Saving...' : 'Create Gift Message'}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
