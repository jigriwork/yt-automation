"use client"

import { useEffect, useState } from "react"
import { Plus, Settings2, RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type ChannelRow = {
  id: string
  name: string
  is_active?: boolean
  status?: "active" | "paused"
  queued?: number
  published?: number
  error?: boolean
}

type ChannelsApiResponse = {
  ok: boolean
  data?: {
    channels: ChannelRow[]
  }
}

export default function ChannelsPage() {
  const [channels, setChannels] = useState<ChannelRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchChannels() {
      try {
        const res = await fetch("/api/channels")
        if (res.ok) {
          const payload = (await res.json()) as ChannelsApiResponse
          setChannels(payload.data?.channels ?? [])
        } else {
          // Mock data fallback if endpoint fails/empty
          setChannels([
            { id: "1", name: "HistoryFacts", status: "active", queued: 12, published: 45, error: false },
            { id: "2", name: "TechInsider", status: "active", queued: 5, published: 122, error: false },
            { id: "3", name: "CryptoDaily", status: "paused", queued: 0, published: 8, error: true },
            { id: "4", name: "SpaceExploration", status: "active", queued: 24, published: 2, error: false },
          ])
        }
      } catch (err) {
        console.error("Failed to load channel data:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchChannels()
  }, [])

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Channels</h1>
          <p className="text-muted-foreground">Manage your automated YouTube channels.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Channel
          </Button>
        </div>
      </div>

      <Card className="flex-1">
        <CardHeader>
          <CardTitle>Connected Channels</CardTitle>
          <CardDescription>
            View status, pipeline queues, and publishing history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[300px]">Channel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Queued Items</TableHead>
                <TableHead className="text-right">Total Published</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    Loading channel data...
                  </TableCell>
                </TableRow>
              ) : channels.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center font-medium">
                    No channels found. Add one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                channels.map((channel) => (
                  <TableRow key={channel.id}>
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{channel.name}</span>
                        <span className="text-xs text-muted-foreground font-normal">ID: {channel.id}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {(channel.is_active ?? channel.status === "active") ? (
                        <Badge variant="default" className="bg-green-500/10 text-green-500 hover:bg-green-500/20 shadow-none">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Paused</Badge>
                      )}
                      {channel.error && (
                        <Badge variant="destructive" className="ml-2">Needs Attention</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">{channel.queued}</TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">{channel.published}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon">
                        <Settings2 className="h-4 w-4" />
                        <span className="sr-only">Settings</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
