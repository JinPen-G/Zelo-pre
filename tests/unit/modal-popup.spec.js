import { createElement, useState } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AdminFeedbackProvider, Modal, Table } from '@preview/ui/admin';
import { MemoryRouter } from 'react-router-dom';

const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (originalScrollIntoView) HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
  else delete HTMLElement.prototype.scrollIntoView;
});

function Bill() {
  const [open, setOpen] = useState(true);
  return createElement(
    Modal,
    { open, title: '账单明细', footer: null, onCancel: () => setOpen(false) },
    createElement(Table, {
      rowKey: 'id',
      pagination: false,
      columns: [
        { title: '编号', dataIndex: 'id' },
        { title: '用车人', dataIndex: 'name' },
      ],
      dataSource: [{ id: '001', name: '张三' }],
    }),
  );
}

test('column selection inside a retained modal keeps the parent open and toggles its column', async () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  HTMLElement.prototype.scrollIntoView = () => {};
  render(createElement(MemoryRouter, null, createElement(AdminFeedbackProvider, null, createElement(Bill))));
  const bill = await screen.findByRole('dialog', { name: '账单明细' });
  fireEvent.click(within(bill).getByRole('combobox', { name: '显示或隐藏列' }));
  const option = await screen.findByRole('option', { name: '用车人' });
  fireEvent.pointerDown(option);
  fireEvent.click(option);
  await waitFor(() => expect(within(bill).queryByRole('columnheader', { name: /用车人/ })).toBeNull());
  expect(screen.getByRole('dialog', { name: '账单明细' })).toBeVisible();
  fireEvent.pointerDown(option);
  fireEvent.click(option);
  await waitFor(() => expect(within(bill).getByRole('columnheader', { name: /用车人/ })).toBeVisible());
  fireEvent.keyDown(option, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('option', { name: '用车人' })).toBeNull());
  expect(screen.getByRole('dialog', { name: '账单明细' })).toBeVisible();
  fireEvent.click(within(bill).getByRole('button', { name: '关闭' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: '账单明细' })).toBeNull());
});
