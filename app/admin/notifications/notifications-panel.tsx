"use client";

import * as React from "react";
import type {
  NotificationSettings,
  NotificationTemplateKey,
} from "@/lib/email";
import {
  saveNotificationSettingsAction,
  saveNotificationTemplateAction,
  sendTestEmailToMeAction,
} from "@/app/admin/notifications/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface TemplateRow {
  key: NotificationTemplateKey;
  subject: string;
  body: string;
}

export function NotificationsPanel({
  initialSettings,
  initialTemplates,
}: {
  initialSettings: NotificationSettings;
  initialTemplates: TemplateRow[];
}) {
  const [highRiskEnabled, setHighRiskEnabled] = React.useState(
    initialSettings.highRiskAlertEnabled
  );
  const [digestDay, setDigestDay] = React.useState(initialSettings.digestDay);
  const [digestTime, setDigestTime] = React.useState(initialSettings.digestTime);
  const [reminderHours, setReminderHours] = React.useState(
    initialSettings.reminderHoursBefore
  );

  const [selectedKey, setSelectedKey] = React.useState<NotificationTemplateKey>(
    initialTemplates[0]?.key ?? "invite"
  );
  const [templates, setTemplates] = React.useState(initialTemplates);
  const activeTemplate =
    templates.find((t) => t.key === selectedKey) ?? templates[0];

  const [pending, setPending] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(
    null
  );

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setMsg(null);
    const res = await saveNotificationSettingsAction({
      highRiskAlertEnabled: highRiskEnabled,
      digestDay,
      digestTime,
      reminderHoursBefore: reminderHours,
    });
    setPending(false);
    setMsg(
      res.ok
        ? { ok: true, text: "Notification settings saved." }
        : { ok: false, text: res.error }
    );
  }

  async function handleSaveTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTemplate) return;
    setPending(true);
    setMsg(null);
    const res = await saveNotificationTemplateAction(activeTemplate);
    setPending(false);
    setMsg(
      res.ok
        ? { ok: true, text: `Template "${activeTemplate.key}" saved.` }
        : { ok: false, text: res.error }
    );
  }

  async function handleTestEmail() {
    setPending(true);
    setMsg(null);
    const res = await sendTestEmailToMeAction(selectedKey);
    setPending(false);
    setMsg(
      res.ok
        ? { ok: true, text: `Test email (${selectedKey}) sent to your account.` }
        : { ok: false, text: res.error }
    );
  }

  function updateActiveTemplate(patch: Partial<TemplateRow>) {
    setTemplates((prev) =>
      prev.map((t) => (t.key === selectedKey ? { ...t, ...patch } : t))
    );
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Notification Schedule & Toggles</CardTitle>
          <CardDescription>
            Control automatic high-risk alerts, weekly mentor digests, and meeting reminders.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={highRiskEnabled}
                onChange={(e) => setHighRiskEnabled(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Send email to mentor when a student moves to HIGH risk</span>
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Digest Day</span>
                <select
                  value={digestDay}
                  onChange={(e) => setDigestDay(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(
                    (d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    )
                  )}
                </select>
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Digest Time (UTC)</span>
                <input
                  type="time"
                  value={digestTime}
                  onChange={(e) => setDigestTime(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">
                  Meeting Reminder (hours before)
                </span>
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={reminderHours}
                  onChange={(e) => setReminderHours(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
            </div>

            <Button type="submit" size="sm" disabled={pending}>
              Save settings
            </Button>
          </form>
        </CardContent>
      </Card>

      {activeTemplate && (
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="text-base">Email Templates</CardTitle>
              <CardDescription>
                Use {"{{placeholders}}"}. Never include private mentor notes in email templates.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={handleTestEmail}
            >
              Send test email to me
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveTemplate} className="space-y-4">
              <label className="block space-y-1 text-xs">
                <span className="text-muted-foreground">Template</span>
                <select
                  value={selectedKey}
                  onChange={(e) =>
                    setSelectedKey(e.target.value as NotificationTemplateKey)
                  }
                  className="w-full sm:w-64 rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {templates.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.key}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-muted-foreground">Subject</span>
                <input
                  type="text"
                  value={activeTemplate.subject}
                  onChange={(e) =>
                    updateActiveTemplate({ subject: e.target.value })
                  }
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-muted-foreground">Body</span>
                <textarea
                  rows={6}
                  value={activeTemplate.body}
                  onChange={(e) => updateActiveTemplate({ body: e.target.value })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
                  required
                />
              </label>

              {msg && (
                <p
                  role="status"
                  className={`text-xs ${
                    msg.ok
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {msg.text}
                </p>
              )}

              <Button type="submit" size="sm" disabled={pending}>
                Save template
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
