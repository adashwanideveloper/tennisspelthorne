import { Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAccess } from '../access';
import { api, ApiError, useApi } from '../api';
import { useChoices } from '../choices';
import { count, PageHead, Pager } from '../components/list';
import { Choice, Confirm, FormDrawer, Input, Loading, Menu, Problem, Select, Status, TextArea, useToast } from '../components/ui';
import { date, day } from '../format';
import type { Paged } from '../types';

type Banner = { id: number; title: string; text: string | null; link: string | null; image_url: string | null; starts_on: string | null; ends_on: string | null; is_active: boolean; position: number; status: string };
type Message = { id: number; title: string; body: string; audience: string; recipients: number; created_at: string };

const PAGES: [string, string][] = [['', 'Nothing'], ['/book', 'Booking'], ['/membership', 'Membership'], ['/bookings', 'My bookings'], ['web', 'A website']];

/** What the club tells its families: pictures on the Home screen, and messages to the phone. */
export function News() {
  const banners = useApi<{ data: Banner[] }>('/banners');
  const [page, setPage] = useState(1);
  const messages = useApi<Paged<Message>>(`/announcements?page=${page}`);
  const [open, setOpen] = useState<Banner | 'new' | 'message' | null>(null);
  const [removing, setRemoving] = useState<Banner | null>(null);
  const { may } = useAccess();
  const toast = useToast();
  const canChange = may('news', true);

  if (!banners.data || !messages.data) return banners.error || messages.error ? <Problem message={(banners.error ?? messages.error)!} retry={() => { banners.reload(); messages.reload(); }} /> : <Loading />;

  return (
    <>
      <PageHead title="Banners and messages" sub="What families see in the app">
        {canChange && <button className="button" onClick={() => setOpen('new')}><Plus size={18} aria-hidden="true" />Add banner</button>}
        {canChange && <button className="button primary" onClick={() => setOpen('message')}><Send size={17} aria-hidden="true" />Send message</button>}
      </PageHead>

      <section className="panel">
        <div className="panel-head"><h2>Banners on the Home screen</h2></div>
        {banners.data.data.length === 0 ? <p className="note">No banners. The Home screen looks fine without them, too.</p> : (
          <ul className="banners">
            {banners.data.data.map((banner) => (
              <li key={banner.id}>
                {banner.image_url ? <img src={banner.image_url} alt="" /> : <span className="no-image">No picture</span>}
                <div>
                  <p><strong>{banner.title}</strong>{banner.text && <small>{banner.text}</small>}</p>
                  {canChange && <Menu label={`Actions for ${banner.title}`} actions={[{ label: 'Edit', icon: Pencil, onSelect: () => setOpen(banner) }, { label: 'Remove', icon: Trash2, danger: true, onSelect: () => setRemoving(banner) }]} />}
                </div>
                <p className="terms"><Status text={banner.status} />{(banner.starts_on || banner.ends_on) && <span>{banner.starts_on && `From ${day(banner.starts_on)}`} {banner.ends_on && `until ${day(banner.ends_on)}`}</span>}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <div className="panel-head"><h2>Messages</h2></div>
        {messages.data.data.length === 0 ? <p className="note">Send a message when a class moves, a tournament comes or the courts are closed.</p> : (
          <ul className="rows">
            {messages.data.data.map((message) => <li key={message.id}><div className="message"><strong>{message.title}</strong><p className="text">{message.body}</p><small>{date(message.created_at)}, {message.audience}, {count(message.recipients, 'family', 'families')}</small></div></li>)}
          </ul>
        )}
        <Pager meta={messages.data.meta} onPage={setPage} />
      </section>

      {open === 'message' && <MessageForm onClose={() => setOpen(null)} onSaved={messages.reload} />}
      {open && open !== 'message' && <BannerForm banner={open === 'new' ? null : open} onClose={() => setOpen(null)} onSaved={banners.reload} />}
      {removing && <Confirm title={`Remove "${removing.title}"?`} text="It disappears from the app. To bring it back later, switch it off instead." action="Remove" danger onClose={() => setRemoving(null)} onConfirm={async () => {
        await api('DELETE', `/banners/${removing.id}`);
        toast('Banner removed');
        banners.reload();
      }} />}
    </>
  );
}

function MessageForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [audience, setAudience] = useState('everyone');
  const { classes } = useChoices();
  const toast = useToast();

  return (
    <FormDrawer title="Send a message" save="Send now" onClose={onClose} submit={async (values) => {
      const { data } = await api<{ data: Message }>('POST', '/announcements', values);
      toast(`Sent to ${count(data.recipients, 'family', 'families')}`);
      onSaved();
    }}>
      <p className="lead">It appears under the bell in the app and as a notification on the phone. A message cannot be called back.</p>
      <Choice label="Who gets it?" name="audience" value={audience} onChange={setAudience} options={[['everyone', 'All families'], ['members', 'Members'], ['class', 'One class']]} />
      {audience === 'class' && <Select label="Class" name="programme_id" placeholder="Choose" options={classes} />}
      <Input label="Title" name="title" placeholder="No tennis this Sunday" maxLength={100} />
      <TextArea label="Message" name="body" placeholder="The courts are closed because of the storm. All classes go on from Monday." rows={5} maxLength={1000} />
    </FormDrawer>
  );
}

function BannerForm({ banner, onClose, onSaved }: { banner: Banner | null; onClose: () => void; onSaved: () => void }) {
  const known = PAGES.some(([key]) => key === (banner?.link ?? ''));
  const [target, setTarget] = useState(known ? banner?.link ?? '' : 'web');
  const [image, setImage] = useState<File | null>(null);
  const toast = useToast();

  return (
    <FormDrawer title={banner ? 'Edit banner' : 'Add a banner'} save={banner ? 'Save changes' : 'Add banner'} onClose={onClose} submit={async ({ target: _, address, is_active, ...values }) => {
      if (!banner && !image) throw new ApiError('Please choose a picture first.', 0);
      const body = { ...values, link: target === 'web' ? address : target || null, is_active: is_active === '1' };
      const { data } = await api<{ data: Banner }>(banner ? 'PUT' : 'POST', banner ? `/banners/${banner.id}` : '/banners', body);
      if (image) {
        const form = new FormData();
        form.append('image', image);
        await api('POST', `/banners/${data.id}/image`, form).catch((e: ApiError) => {
          // The texts are saved. A new banner without its picture would look unfinished, so it goes again.
          if (!banner) api('DELETE', `/banners/${data.id}`).catch(() => {});
          throw new ApiError(e.fields.image ?? e.message, 0);
        });
      }
      toast(banner ? 'Changes saved' : 'The banner is in the app');
      onSaved();
    }}>
      <Input label="Title" name="title" placeholder="Easter tennis camp" defaultValue={banner?.title} maxLength={80} />
      <Input label="Text" name="text" placeholder="Four days of tennis for ages 6 to 12" defaultValue={banner?.text ?? ''} maxLength={160} optional />
      <div className="field">
        <label htmlFor="banner-image">Picture</label>
        <input id="banner-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] ?? null)} />
        <p className="hint">{banner?.image_url ? 'Choose one only to replace the picture. ' : ''}Twice as wide as high looks best, at least 1200 x 600 pixels.</p>
      </div>
      <Select label="What opens when someone taps it?" name="target" value={target} onChange={(event) => setTarget(event.target.value)} options={PAGES} optional />
      {target === 'web' && <Input label="Address" name="address" type="url" placeholder="https://www.example.com/camp" defaultValue={known ? '' : banner?.link ?? ''} />}
      <div className="pair">
        <Input label="First day" name="starts_on" type="date" defaultValue={banner?.starts_on ?? ''} optional />
        <Input label="Last day" name="ends_on" type="date" defaultValue={banner?.ends_on ?? ''} optional />
      </div>
      <Input label="Place in the row" name="position" type="number" min={0} max={999} defaultValue={banner?.position ?? 0} hint="The lowest number comes first." />
      <Choice label="Show it?" name="is_active" defaultValue={banner?.is_active === false ? '0' : '1'} options={[['1', 'Show'], ['0', 'Switched off']]} />
    </FormDrawer>
  );
}
