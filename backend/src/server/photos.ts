import sharp from 'sharp';
import { randomToken, sameText, sign } from './crypto';
import { Refused } from './errors';
import { Photo, Player } from './models';

const SIZE = 640;
const MAX_BYTES = 8 * 1024 * 1024;

/** Saves the middle of the picture as JPEG. Making it new also removes hidden data, such as the place where it was taken. */
export async function savePhoto(player: Pick<Player, '_id'>, file: unknown) {
  if (!(file instanceof Blob)) throw new Refused({ photo: 'Please choose a photo.' });
  if (file.size > MAX_BYTES) throw new Refused({ photo: 'Choose a smaller file, up to 8 MB.' });

  const source = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 64_000_000 });
  const { format } = await source.metadata().catch(() => ({ format: undefined }));
  if (!['jpeg', 'png', 'webp'].includes(format ?? '')) throw new Refused({ photo: 'Choose a photo in the format JPG, PNG or WebP.' });

  const picture = await source.rotate().resize(SIZE, SIZE, { fit: 'cover' }).flatten({ background: '#ffffff' }).jpeg({ quality: 85 }).toBuffer().catch(() => {
    throw new Refused({ photo: 'This picture could not be read. Please choose another one.' });
  });

  await Photo.replaceOne({ _id: player._id }, { picture, updated_at: new Date() }, { upsert: true });
  await Player.updateOne({ _id: player._id }, { photo: randomToken().slice(0, 8) });
}

export async function removePhoto(player: Pick<Player, '_id'>) {
  await Player.updateOne({ _id: player._id }, { photo: null });
  await Photo.deleteOne({ _id: player._id });
}

/* Photos of children are private. They can only be opened with a signed link that stops working after a few hours. */

const signature = (id: number, version: string, until: number) => sign(`photo ${id} ${version} ${until}`);

/** Without the address of the server, so it works on localhost, in the WiFi and on the domain. */
export function photoLink({ _id, photo }: Pick<Player, '_id' | 'photo'>) {
  if (!photo) return null;
  // The same link for a whole hour, so phones do not load the picture again each time.
  const until = (Math.floor(Date.now() / 3_600_000) + 6) * 3600;
  return `/api/photos/${_id}?v=${photo}&until=${until}&signature=${signature(_id, photo, until)}`;
}

/** The picture behind a link, or null when the link is wrong or too old. */
export async function openPhoto(id: number, link: URLSearchParams) {
  const until = Number(link.get('until'));
  const isRight = sameText(link.get('signature') ?? '', signature(id, link.get('v') ?? '', until));
  return isRight && until * 1000 > Date.now() ? ((await Photo.findById(id).lean())?.picture ?? null) : null;
}
