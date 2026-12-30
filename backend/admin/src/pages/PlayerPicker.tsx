import { useState } from 'react';
import { ApiError, useApi } from '../api';
import { SearchBox } from '../components/list';
import { FormDrawer } from '../components/ui';
import type { AdminPlayer, Paged } from '../types';

/** Finds a player and does something with them: books a place or adds them to a class. */
export function PlayerPicker({ title, save, note, submit, onClose }: { title: string; save: string; note: string; submit: (player: AdminPlayer) => Promise<void>; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const [player, setPlayer] = useState<AdminPlayer | null>(null);
  const { data } = useApi<Paged<AdminPlayer>>(`/players?status=active&per_page=8&search=${encodeURIComponent(search)}`);

  return (
    <FormDrawer title={title} save={save} onClose={onClose} submit={async () => {
      if (!player) throw new ApiError('Please choose a player first.', 0);
      await submit(player);
    }}>
      <p className="note plain">{note}</p>
      {player ? (
        <div className="picked"><span>{player.name}, {player.age}<small>{player.status}</small></span><button type="button" className="button small" onClick={() => setPlayer(null)}>Change</button></div>
      ) : (
        <>
          <SearchBox value={search} onChange={setSearch} placeholder="Name, parent or Player ID" />
          <ul className="picker">
            {data?.data.map((entry) => (
              <li key={entry.id}><button type="button" onClick={() => setPlayer(entry)}>{entry.name}, {entry.age}<small>{entry.status}. Parent: {entry.parent.name}</small></button></li>
            ))}
            {data?.data.length === 0 && <li className="note">No player found.</li>}
          </ul>
        </>
      )}
    </FormDrawer>
  );
}

/** Options for a coach or location list. */
export function useChoices() {
  const coaches = useApi<Paged<{ id: number; name: string }>>('/coaches?status=active&per_page=100');
  const locations = useApi<{ data: { id: number; name: string; is_active: boolean }[] }>('/locations');
  const sports = useApi<{ data: { id: number; name: string; is_active: boolean }[] }>('/sports');
  const pairs = (list?: { id: number; name: string }[]) => (list ?? []).map((item): [string, string] => [String(item.id), item.name]);

  return { ready: !!(coaches.data && locations.data && sports.data), coaches: pairs(coaches.data?.data), locations: pairs(locations.data?.data), sports: pairs(sports.data?.data) };
}

