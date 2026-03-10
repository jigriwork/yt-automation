"use client"

import { useEffect, useState } from "react"
import { Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

type ChannelPromptProfile = {
  channelId: string
  slug: string
  name: string
  promptProfile: "islamic_stories_lessons" | "curiosity_mystery_facts" | null
}

type SettingsPayload = {
  globalPublishEnabled: boolean
  defaultQualityThreshold: number
  activeTextProvider: "mock" | "openai"
  channelPromptProfiles: ChannelPromptProfile[]
}

type SettingsApiResponse = {
  ok: boolean
  data?: {
    settings: SettingsPayload
  }
}

export default function SettingsPage() {
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [settings, setSettings] = useState<SettingsPayload | null>(null)

  const fetchSettings = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/system/settings")
      if (!res.ok) throw new Error("Failed to load settings")
      const payload = (await res.json()) as SettingsApiResponse
      setSettings(payload.data?.settings ?? null)
    } catch (error) {
      console.error(error)
      setSettings(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const handleSave = async () => {
    if (!settings) return
    setSaving(true)
    try {
      const res = await fetch("/api/system/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      })
      if (!res.ok) throw new Error("Failed to save settings")
      const payload = (await res.json()) as SettingsApiResponse
      setSettings(payload.data?.settings ?? settings)
    } catch (error) {
      console.error(error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 h-full max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">Manage core system preferences and LLM routing.</p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? (
            <span className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save Changes
        </Button>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Generation Thresholds</CardTitle>
            <CardDescription>
              Score requirements before content can automatically proceed to the next stage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Min Script Score</label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round((settings?.defaultQualityThreshold ?? 0.75) * 100)}
                  onChange={(event) => {
                    const next = Number(event.target.value) / 100
                    setSettings((prev) =>
                      prev
                        ? {
                          ...prev,
                          defaultQualityThreshold: next,
                        }
                        : prev,
                    )
                  }}
                  disabled={loading}
                  className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <span className="w-12 text-right text-sm font-mono">{Math.round((settings?.defaultQualityThreshold ?? 0.75) * 100)}/100</span>
              </div>
              <p className="text-[13px] text-muted-foreground">Scripts scoring below this will be rejected and regenerated.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Text Generation Provider</CardTitle>
            <CardDescription>Select the active text generation backend for the pipeline.</CardDescription>
          </CardHeader>
          <CardContent>
            <select
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              value={settings?.activeTextProvider ?? "mock"}
              onChange={(event) =>
                setSettings((prev) =>
                  prev
                    ? {
                      ...prev,
                      activeTextProvider: event.target.value as "mock" | "openai",
                    }
                    : prev,
                )
              }
              disabled={loading}
            >
              <option value="mock">Mock (provider-ready mode)</option>
              <option value="openai">OpenAI</option>
            </select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Automation Toggles</CardTitle>
            <CardDescription>Enable or disable global behavior limits.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <label className="text-base font-medium">Global Publish Enabled</label>
                <p className="text-sm text-muted-foreground">
                  Master kill switch for publish queue processing.
                </p>
              </div>
              <button
                onClick={() =>
                  setSettings((prev) =>
                    prev
                      ? {
                        ...prev,
                        globalPublishEnabled: !prev.globalPublishEnabled,
                      }
                      : prev,
                  )
                }
                className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background bg-primary"
                role="switch"
                aria-checked={settings?.globalPublishEnabled ?? false}
              >
                <span className={`pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0 transition-transform ${(settings?.globalPublishEnabled ?? false) ? "translate-x-5" : "translate-x-0"}`} />
              </button>
            </div>

            <div className="space-y-2 rounded-lg border p-4">
              <label className="text-base font-medium">Channel Prompt Profiles</label>
              <p className="text-sm text-muted-foreground">Optional override profile for each channel prompt pack.</p>
              <div className="space-y-3">
                {(settings?.channelPromptProfiles ?? []).map((item) => (
                  <div key={item.channelId} className="grid grid-cols-2 gap-3">
                    <div className="text-sm">{item.name}</div>
                    <select
                      className="rounded-md border bg-background px-3 py-1.5 text-sm"
                      value={item.promptProfile ?? ""}
                      onChange={(event) => {
                        const value = event.target.value || null
                        setSettings((prev) =>
                          prev
                            ? {
                              ...prev,
                              channelPromptProfiles: prev.channelPromptProfiles.map((row) =>
                                row.channelId === item.channelId
                                  ? {
                                    ...row,
                                    promptProfile: value as "islamic_stories_lessons" | "curiosity_mystery_facts" | null,
                                  }
                                  : row,
                              ),
                            }
                            : prev,
                        )
                      }}
                    >
                      <option value="">Auto (from channel niche/slug)</option>
                      <option value="islamic_stories_lessons">Islamic Stories / Lessons</option>
                      <option value="curiosity_mystery_facts">Curiosity / Mystery / Facts</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
          <CardFooter>
            {loading ? <p className="text-sm text-muted-foreground">Loading settings...</p> : null}
          </CardFooter>
        </Card>

        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>Destructive actions that cannot be easily undone.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-sm">Purge Pipeline</h4>
                <p className="text-sm text-muted-foreground">Removes all items currently in the pipeline. Does not affect published videos.</p>
              </div>
              <Button variant="destructive" size="sm">Purge All Jobs</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
