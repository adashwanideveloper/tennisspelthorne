import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccess } from '../access';
import { ApiError, useApi } from '../api';
import { SearchBox } from '../components/list';
import { Avatar, FormDrawer } from '../components/ui';
import type { AdminPlayer, Paged } from '../types';

/** The name of a player. Roles that can open the player get a link. */
export function PlayerLink({ id, name }: { id: number; name: string }) {
  const { may } = useAccess();
  return may('people') ? <Link className="quiet" to={`/players/${id}`}>{name}</Link> : name;
}

/** Finds a player and does something with them: books a place, adds them to a class or gives them a plan. */
export function PlayerPicker({ title, save, note, submit, onClose }: { title: string; save: string; note: string; submit: (player: AdminPlayer) => Promise<void>; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const [player, setPlayer] = useState<AdminPlayer | null>(null);
  const { data } = useApi<Paged<AdminPlayer>>(`/players?status=active&per_page=8&search=${encodeURIComponent(search)}`);

  return (
    <FormDrawer title={title} save={save} onClose={onClose} submit={async () => {
      if (!player) throw new ApiError('Please choose a player first.', 0);
      await submit(player);
    }}>
      <p className="lead">{note}</p>
      {player ? (
        <div className="picked"><Avatar name={player.name} id={player.id} photo={player.photo_url} /><span>{player.name}, {player.age}<small>{player.status}</small></span><button type="button" className="button small" onClick={() => setPlayer(null)}>Change</button></div>
      ) : (
        <>
          <SearchBox value={search} onChange={setSearch} placeholder="Name, parent or Player ID" />
          <ul className="picker">
            {data?.data.map((entry) => (
              <li key={entry.id}><button type="button" onClick={() => setPlayer(entry)}><Avatar name={entry.name} id={entry.id} photo={entry.photo_url} /><span>{entry.name}, {entry.age}<small>{entry.status}. Parent: {entry.parent.name}</small></span></button></li>
            ))}
            {data?.data.length === 0 && <li className="note">No player found.</li>}
          </ul>
        </>
      )}
    </FormDrawer>
  );
}
