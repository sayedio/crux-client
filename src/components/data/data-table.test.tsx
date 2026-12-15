import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DataTable, type ColumnDef } from './data-table';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

interface Row {
  id: string;
  name: string;
}

const rows: Row[] = [
  { id: '1', name: 'Arif Rahman' },
  { id: '2', name: 'Nusrat Jahan' },
];

const columns: ColumnDef<Row>[] = [
  {
    id: 'name',
    header: 'Name',
    cell: (r) => r.name,
    sortKey: { asc: 'name', desc: '-name' },
    mobile: 'title',
  },
];

function setup(overrides: Partial<React.ComponentProps<typeof DataTable<Row>>> = {}) {
  return render(
    <DataTable<Row>
      caption="Doctors"
      columns={columns}
      rows={rows}
      getRowId={(r) => r.id}
      getRowHref={(r) => `/doctors/${r.id}` as never}
      isLoading={false}
      empty={<p>No doctors match</p>}
      {...overrides}
    />,
  );
}

describe('DataTable', () => {
  it('renders a captioned table with one row per record', () => {
    setup();
    expect(screen.getByRole('table', { name: 'Doctors' })).toBeInTheDocument();
    expect(screen.getAllByText('Arif Rahman').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('row')).toHaveLength(rows.length + 1);
  });

  it('shows the empty state instead of a table when there are no rows', () => {
    setup({ rows: [] });
    expect(screen.getByText('No doctors match')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows a skeleton while loading', () => {
    setup({ isLoading: true, rows: undefined });
    expect(screen.queryByRole('table', { name: 'Doctors' })).not.toBeInTheDocument();
  });

  it('flips the sort direction from the header and reports it', () => {
    const onChange = vi.fn();
    setup({ sort: { value: 'name', onChange } });
    const header = screen.getByRole('columnheader', { name: /name/i });
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    fireEvent.click(screen.getByRole('button', { name: /name/i }));
    expect(onChange).toHaveBeenCalledWith('-name');
  });

  it('opens the record when a row is clicked', () => {
    push.mockClear();
    setup();
    fireEvent.click(screen.getAllByRole('row')[1]!);
    expect(push).toHaveBeenCalledWith('/doctors/1');
  });

  it('dims the rows, and marks the table busy, while the next page loads', () => {
    const { container } = setup({ isFetching: true });
    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
  });
});
