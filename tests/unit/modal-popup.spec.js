import { createElement, useState } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AdminFeedbackProvider, DatePicker, Form, Modal, Select, Table } from '@preview/ui/admin';
import { MemoryRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';

const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (originalScrollIntoView) HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
  else delete HTMLElement.prototype.scrollIntoView;
});

test('a portaled control can remove its ownership on selection without dismissing its retained form', async () => {
  const cancel = vi.fn();
  function Editor() {
    const [open, setOpen] = useState(true);
    const [popup, setPopup] = useState(false);
    const [choice, setChoice] = useState('未选择');
    return createElement(
      Modal,
      {
        open,
        title: '编辑记录',
        footer: null,
        onCancel: () => {
          cancel();
          setOpen(false);
        },
      },
      createElement('input', { 'aria-label': '备注草稿', defaultValue: '保留草稿' }),
      createElement(
        'button',
        {
          'aria-controls': popup ? 'retained-control-popup' : undefined,
          'aria-expanded': popup,
          onClick: () => setPopup(true),
        },
        choice,
      ),
      popup &&
        createPortal(
          createElement(
            'div',
            { id: 'retained-control-popup' },
            createElement(
              'button',
              {
                onClick: () => {
                  setChoice('已确认');
                  setPopup(false);
                },
              },
              '确认选择',
            ),
          ),
          document.body,
        ),
    );
  }
  render(
    createElement(MemoryRouter, null, createElement(AdminFeedbackProvider, null, createElement(Editor))),
  );
  fireEvent.click(await screen.findByRole('button', { name: '未选择' }));
  const confirm = screen.getByRole('button', { name: '确认选择' });
  fireEvent(confirm, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
  fireEvent.click(confirm);
  await waitFor(() => expect(screen.queryByRole('button', { name: '确认选择' })).toBeNull());
  expect(cancel).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog', { name: '编辑记录' })).toBeVisible();
  expect(screen.getByRole('textbox', { name: '备注草稿' })).toHaveValue('保留草稿');
  expect(screen.getByRole('button', { name: '已确认' })).toBeVisible();
  fireEvent(document.body, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
  fireEvent.click(document.body);
  await waitFor(() => expect(cancel).toHaveBeenCalledOnce());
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

test('Escape closes a searchable multiple select before its parent form and keeps the selection', async () => {
  const cancel = vi.fn();
  function Editor() {
    const [open, setOpen] = useState(true);
    const [value, setValue] = useState(['station']);
    return createElement(
      Modal,
      {
        open,
        title: '适用据点',
        footer: null,
        onCancel: () => {
          cancel();
          setOpen(false);
        },
      },
      createElement(
        Form.Item,
        {},
        createElement(Select, {
          'aria-label': '据点范围',
          mode: 'multiple',
          showSearch: true,
          value,
          onChange: setValue,
          options: [{ value: 'station', label: '活动据点' }],
        }),
      ),
    );
  }
  render(
    createElement(MemoryRouter, null, createElement(AdminFeedbackProvider, null, createElement(Editor))),
  );
  const input = await screen.findByRole('combobox', { name: '据点范围' });
  fireEvent.mouseDown(input);
  await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
  fireEvent.keyDown(input, { key: 'Escape', code: 'Escape', keyCode: 27 });
  await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false'));
  expect(cancel).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog', { name: '适用据点' })).toBeVisible();
  expect(screen.getByText('活动据点', { selector: '.ant-select-selection-item-content' })).toBeVisible();
  fireEvent.keyDown(input, { key: 'Escape', code: 'Escape', keyCode: 27 });
  await waitFor(() => expect(screen.queryByRole('dialog', { name: '适用据点' })).toBeNull());
});

test('Escape closes the date panel before the modal and keeps the draft', async () => {
  const cancel = vi.fn();
  function Editor() {
    const [open, setOpen] = useState(true);
    return createElement(
      Modal,
      {
        open,
        title: '调价计划',
        footer: null,
        onCancel: () => {
          cancel();
          setOpen(false);
        },
      },
      createElement('input', { 'aria-label': '计划摘要', defaultValue: '节日价格调整' }),
      createElement(
        ConfigProvider,
        { theme: { token: { motion: false } } },
        createElement(DatePicker, {
          'aria-label': '生效时间',
          showTime: true,
          needConfirm: true,
          getPopupContainer: (trigger) => trigger.closest('[role="dialog"]'),
        }),
      ),
    );
  }
  render(
    createElement(MemoryRouter, null, createElement(AdminFeedbackProvider, null, createElement(Editor))),
  );
  const input = screen.getByRole('textbox', { name: '生效时间' });
  input.focus();
  fireEvent.click(input);
  await waitFor(() =>
    expect(
      document.querySelector('.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)'),
    ).toBeInTheDocument(),
  );
  fireEvent.keyDown(input, { key: 'Escape', code: 'Escape', keyCode: 27 });
  await waitFor(() =>
    expect(document.querySelector('.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)')).toBeNull(),
  );
  expect(cancel).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog', { name: '调价计划' })).toBeVisible();
  expect(screen.getByRole('textbox', { name: '计划摘要' })).toHaveValue('节日价格调整');
  fireEvent.keyDown(input, { key: 'Escape', code: 'Escape', keyCode: 27 });
  await waitFor(() => expect(screen.queryByRole('dialog', { name: '调价计划' })).toBeNull());
});
