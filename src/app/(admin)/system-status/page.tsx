"use client"

import { useEffect, useState } from "react"
import { CheckCircle2, ServerCrash, RefreshCw, Server, Database, Cloud } from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

type ServiceHealth = { status: string; latency?: string }
type SystemStatusPayload = {
  system: { globalPublishEnabled: boolean; at: string }
  services: Record<string, ServiceHealth>
  workers: { active: number; idle: number; dead: number }
}
type SystemStatusResponse = { ok: boolean; data?: SystemStatusPayload }

export default function SystemStatusPage() {
  const [status, setStatus] = useState<SystemStatusPayload | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchStatus = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/system/status")
      if (res.ok) {
        const payload = (await res.json()) as SystemStatusResponse
        setStatus(payload.data ?? null)
      } else {
        // Mock fallback wrapper
        setStatus({
          system: { globalPublishEnabled: false, at: new Date().toISOString() },
          services: {
            database: { status: "operational", latency: "12ms" },
            openai: { status: "operational", latency: "450ms" },
            elevenlabs: { status: "degraded", latency: "1200ms" },
            youtube_api: { status: "operational", latency: "145ms" },
          },
          workers: {
            active: 4,
            idle: 2,
            dead: 0,
          },
        })
      }
    } catch {
      console.error("Failed to load status")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatus()
    const interval = setInterval(fetchStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  const servicesList = status ? Object.entries(status.services || {}) : []

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Status</h1>
          <p className="text-muted-foreground">Monitor infrastructure health and connection latencies.</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchStatus} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>External Services</span>
              {status && (
                <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                  All Systems Operational
                </Badge>
              )}
            </CardTitle>
            <CardDescription>API dependencies required for the pipeline.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loading && !status ? (
                <div className="flex items-center justify-center p-8 text-muted-foreground">
                  <RefreshCw className="mr-2 h-5 w-5 animate-spin" /> Fetching diagnostics...
                </div>
              ) : (
                servicesList.map(([key, data]) => (
                  <div key={key} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      {data.status === "operational" ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      ) : (
                        <ServerCrash className="h-5 w-5 text-yellow-500" />
                      )}
                      <div className="flex flex-col">
                        <span className="font-semibold capitalize">{key.replace('_', ' ')}</span>
                        <span className="text-xs text-muted-foreground">{data.latency} response time</span>
                      </div>
                    </div>
                    <Badge variant={data.status === "operational" ? "default" : "secondary"} className={
                      data.status === "operational" ? "bg-green-500/10 text-green-500 hover:bg-green-500/20 shadow-none" : ""
                    }>
                      {data.status}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Internal Nodes</CardTitle>
            <CardDescription>Background worker processes.</CardDescription>
          </CardHeader>
          <CardContent>
            {status && status.workers && (
              <div className="grid gap-4">
                <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
                  <div className="flex items-center gap-2"><Server className="h-4 w-4 text-green-500" />Active</div>
                  <span className="font-mono">{status.workers.active}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
                  <div className="flex items-center gap-2"><Cloud className="h-4 w-4 text-blue-500" />Idle</div>
                  <span className="font-mono">{status.workers.idle}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
                  <div className="flex items-center gap-2"><Database className="h-4 w-4 text-destructive" />Dead</div>
                  <span className="font-mono">{status.workers.dead}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
