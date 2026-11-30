'use client'

import { useRef, useState, useTransition } from 'react'
import { FileAudio, FileText, Link2, StickyNote, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { addCorpusItem } from '@/lib/actions/corpus'
import { createClient } from '@/lib/supabase/client'
import type { CorpusKind } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

export function FeedForm() {
  return (
    <Tabs defaultValue="article">
      <TabsList>
        <TabsTrigger value="article">
          <FileText className="size-3.5" /> Artikel
        </TabsTrigger>
        <TabsTrigger value="note">
          <StickyNote className="size-3.5" /> Note
        </TabsTrigger>
        <TabsTrigger value="link">
          <Link2 className="size-3.5" /> Link
        </TabsTrigger>
        <TabsTrigger value="media">
          <FileAudio className="size-3.5" /> Video / lyd
        </TabsTrigger>
      </TabsList>

      <TabsContent value="article" className="mt-5">
        <TextForm kind="article" bodyLabel="Artikeltekst" bodyRequired withMeta />
      </TabsContent>

      <TabsContent value="note" className="mt-5">
        <TextForm
          kind="note"
          bodyLabel="Note"
          bodyRequired
          placeholder="Den halve idé du fik i bilen…"
        />
      </TabsContent>

      <TabsContent value="link" className="mt-5">
        <TextForm kind="link" withUrl urlRequired withMeta />
      </TabsContent>

      <TabsContent value="media" className="mt-5">
        <MediaForm />
      </TabsContent>
    </Tabs>
  )
}

function TextForm({
  kind,
  bodyLabel,
  bodyRequired,
  placeholder,
  withUrl,
  urlRequired,
  withMeta,
}: {
  kind: CorpusKind
  bodyLabel?: string
  bodyRequired?: boolean
  placeholder?: string
  withUrl?: boolean
  urlRequired?: boolean
  withMeta?: boolean
}) {
  const [pending, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)
  const [proud, setProud] = useState(false)
  const [flop, setFlop] = useState(false)

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const res = await addCorpusItem({
        kind,
        title: String(formData.get('title') ?? ''),
        body: String(formData.get('body') ?? ''),
        url: String(formData.get('url') ?? ''),
        publishedAt: String(formData.get('published_at') ?? '') || undefined,
        isProud: proud,
        isFlop: flop,
        tags: String(formData.get('tags') ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      })

      if (res.ok) {
        formRef.current?.reset()
        setProud(false)
        setFlop(false)
        toast.success('Fodret. Buttler har læst den.')
      } else {
        toast.error(res.error)
      }
    })
  }

  return (
    <form ref={formRef} action={onSubmit} className="max-w-2xl space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${kind}-title`}>Titel</Label>
        <Input id={`${kind}-title`} name="title" required />
      </div>

      {withUrl && (
        <div className="space-y-2">
          <Label htmlFor={`${kind}-url`}>URL</Label>
          <Input id={`${kind}-url`} name="url" type="url" required={urlRequired} />
          <p className="text-xs text-muted-foreground">
            Buttler henter selv indholdet ved næste kørsel.
          </p>
        </div>
      )}

      {bodyLabel && (
        <div className="space-y-2">
          <Label htmlFor={`${kind}-body`}>{bodyLabel}</Label>
          <Textarea
            id={`${kind}-body`}
            name="body"
            rows={kind === 'note' ? 4 : 12}
            required={bodyRequired}
            placeholder={placeholder}
          />
        </div>
      )}

      {withMeta && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor={`${kind}-date`}>Udgivet</Label>
              <Input id={`${kind}-date`} name="published_at" type="date" />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${kind}-tags`}>Emner</Label>
              <Input
                id={`${kind}-tags`}
                name="tags"
                placeholder="bolig, boligskat, renter"
              />
            </div>
          </div>

          <div className="flex gap-8 rounded-md border bg-secondary/30 p-4">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={proud} onCheckedChange={setProud} />
              Stolt af den
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={flop} onCheckedChange={setFlop} />
              Den floppede
            </label>
          </div>
          <p className="-mt-1 text-xs text-muted-foreground">
            Begge flag er guld for smagsprofilen. Buttler lærer mest af yderpunkterne.
          </p>
        </>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? 'Gemmer…' : 'Fodre Buttler'}
      </Button>
    </form>
  )
}

function MediaForm() {
  const [pending, setPending] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')

  async function upload() {
    if (!file || !title.trim()) {
      toast.error('Både titel og fil skal udfyldes.')
      return
    }

    setPending(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Ingen session.')

      const kind: CorpusKind = file.type.startsWith('video') ? 'video' : 'audio'
      const path = `${user.id}/${kind}/${Date.now()}-${file.name}`

      const { error: uploadError } = await supabase.storage
        .from('corpus')
        .upload(path, file, { upsert: false })

      if (uploadError) throw uploadError

      const res = await addCorpusItem({ kind, title, storagePath: path })
      if (!res.ok) throw new Error(res.error)

      setFile(null)
      setTitle('')
      toast.success('Uploadet. Transskribering kommer i Fase 3.')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload fejlede.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="space-y-2">
        <Label htmlFor="media-title">Titel</Label>
        <Input
          id="media-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="media-file">Fil</Label>
        <Input
          id="media-file"
          type="file"
          accept="video/*,audio/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>

      <Button onClick={upload} disabled={pending}>
        <Upload className="size-3.5" />
        {pending ? 'Uploader…' : 'Upload'}
      </Button>

      <p className="text-xs text-muted-foreground">
        Filen gemmes i din private Storage-bucket. Automatisk transskribering
        bygges i Fase 3 — indtil da ligger den som råmateriale uden tekst,
        og indgår derfor ikke i smagsprofilen endnu.
      </p>
    </div>
  )
}
