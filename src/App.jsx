
import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const MONTHS = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
]
const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab']
const LEGACY_CLOSED_WEEKDAY = 1
const REST_DAY_SWITCH_DATE = '2026-05-11'
const STANDARD_CLOSURE_SWITCH_DATE = '2026-09-16'
const STANDARD_CLOSED_WEEKDAY = 3
const REST_DAY_OPTIONS = [
  { value: '', label: 'Nessuno' },
  { value: '0', label: 'Domenica' },
  { value: '1', label: 'Lunedì' },
  { value: '2', label: 'Martedì' },
  { value: '3', label: 'Mercoledì' },
  { value: '4', label: 'Giovedì' },
  { value: '5', label: 'Venerdì' },
  { value: '6', label: 'Sabato' },
]
const DEPARTMENTS = ['CUCINA', 'SALA', 'PIZZERIA']
const CODE_OPTIONS = ['', 'F', 'P', 'M', 'R', 'AS']
const CODE_LABELS = {
  '': 'Vuoto',
  F: 'Ferie',
  P: 'Permesso',
  M: 'Malattia',
  R: 'Riposo',
  AS: 'Assenza',
}
const EMPTY_ENTRY = { code: '', note: '' }
const EMPTY_BALANCE = {
  vacation_previous_balance: '',
  vacation_annual_projection: '',
  permission_previous_balance: '',
  permission_annual_projection: '',
  notes: '',
}
const LOGO_SRC = '/logo-amici-miei.png'

const APP_CSS = `
  :root {
    --bg: #f4efe7;
    --bg-2: #faf7f2;
    --panel: #ffffff;
    --panel-soft: #f8f4ee;
    --line: #ddd2c4;
    --line-2: #e9e1d6;
    --text: #2f2a25;
    --muted: #7d7367;
    --accent: #d58b1d;
    --accent-2: #b66f08;
    --danger: #c2410c;
    --green: #15803d;
    --shadow: 0 14px 30px rgba(79, 55, 27, .08);
    --monday: #f8f0df;
    --monday-head: #f1e1bf;
    --red-date: #fee2e2;
    --red-date-strong: #dc2626;
    --red-date-border: #fca5a5;
  }

  .control label {
    display: block;
    margin-bottom: 7px;
    font-size: 12px;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: .08em;
  }

  .input, .select, .button, .textarea {
    width: 100%;
    border-radius: 16px;
    border: 1px solid var(--line);
    font: inherit;
  }

  .input, .select, .textarea {
    padding: 11px 13px;
    background: #fff;
    color: var(--text);
  }

  .textarea {
    min-height: 90px;
    resize: vertical;
  }

  .button {
    padding: 11px 14px;
    cursor: pointer;
    font-weight: 700;
    background: var(--accent);
    color: #fff;
    border: none;
  }

  .button:hover { background: var(--accent-2); }
  .button.secondary {
    background: #efe7dc;
    color: var(--text);
    border: 1px solid var(--line);
  }
  .button.secondary:hover { background: #e7ddd0; }
  .button.danger {
    background: #b45309;
    color: #fff;
  }
  .button.danger:hover { background: #9a3412; }
  .button.green {
    background: var(--green);
    color: #fff;
  }
  .button.green:hover { background: #166534; }
  .button.ghost {
    background: transparent;
    color: var(--text);
    border: 1px solid var(--line);
  }
  .button.highlight {
    background: #efe7dc;
    color: var(--text);
    border: 1px solid var(--line);
  }
  .button.highlight:hover { background: #e7ddd0; }
  .button:disabled {
    opacity: .65;
    cursor: not-allowed;
  }

  .legend-top,
  .list-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
  }

  .legend-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .legend-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 11px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: #fff;
    font-size: 13px;
  }

  .notice {
    padding: 14px 16px;
    border-radius: 18px;
    border: 1px solid var(--line);
    background: #fffaf2;
    color: var(--muted);
    margin-bottom: 14px;
    line-height: 1.55;
  }

  .notice.error {
    border-color: #f0c0b6;
    background: #fff1ee;
    color: #a14432;
  }

  .admin-box {
    margin-top: 14px;
    display: grid;
    gap: 12px;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    align-items: end;
  }

  .section-card {
    overflow: hidden;
    margin-bottom: 16px;
  }

  .section-head {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    align-items: center;
    padding: 14px 16px;
    background: #fcfaf7;
    border-bottom: 1px solid var(--line-2);
  }

  .section-head h2 {
    margin: 0;
    font-size: 21px;
  }

  .section-meta {
    color: var(--muted);
    font-size: 13px;
  }

  .table-wrap {
    overflow: auto;
  }

  .editor-overlay {
    position: fixed;
    inset: 0;
    background: rgba(43, 33, 21, .24);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    z-index: 70;
  }

  .editor-modal {
    width: min(100%, 760px);
    max-height: min(92vh, 920px);
    overflow: auto;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 22px;
    box-shadow: 0 26px 40px rgba(58, 39, 18, .18);
    padding: 18px;
  }

  .editor-title {
    margin: 0 0 8px;
    font-size: 22px;
  }

  .editor-meta {
    color: var(--muted);
    line-height: 1.5;
    margin-bottom: 14px;
    font-size: 14px;
  }

  .editor-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    justify-content: flex-end;
    margin-top: 14px;
  }

  .field-note {
    font-size: 12px;
    color: var(--muted);
    margin-top: 6px;
    line-height: 1.4;
  }

  .quick-code-grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;
    margin-top: 10px;
  }

  .quick-code-btn {
    border-radius: 12px;
    border: 1px solid var(--line);
    padding: 9px 8px;
    background: #fff;
    font-weight: 800;
    cursor: pointer;
  }

  .quick-code-btn.active {
    outline: 2px solid rgba(213,139,29,.35);
  }

  .range-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-top: 12px;
  }

  .inline-checkbox {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
    color: var(--muted);
    font-size: 13px;
  }

  .summary-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    margin-top: 12px;
  }

  .summary-box {
    border-radius: 16px;
    border: 1px solid var(--line);
    background: var(--panel-soft);
    padding: 12px;
  }

  .summary-box .summary-label {
    font-size: 11px;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: .08em;
  }

  .summary-box .summary-value {
    margin-top: 6px;
    font-size: 20px;
    font-weight: 800;
  }

  .admin-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 900px;
  }

  .admin-table th,
  .admin-table td {
    border-bottom: 1px solid #eadfd1;
    padding: 10px 12px;
    text-align: left;
    vertical-align: middle;
  }

  .admin-table th {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: .08em;
    color: var(--muted);
    background: #fbf7f2;
  }

  .admin-table tbody tr:hover {
    background: #fff9ef;
  }

  .admin-input {
    width: 100%;
    min-width: 100px;
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 9px 10px;
    font: inherit;
    background: #fff;
  }

  .switch-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    border-radius: 999px;
    border: 1px solid var(--line);
    padding: 7px 12px;
    background: #fff;
  }

  .empty-state {
    padding: 22px;
    color: var(--muted);
  }

  .red-date-form {
    display: grid;
    grid-template-columns: 1fr 1fr 2fr auto;
    gap: 12px;
    align-items: end;
  }

  .red-date-list {
    display: grid;
    gap: 10px;
    padding: 16px;
  }

  .red-date-row {
    display: grid;
    grid-template-columns: 160px minmax(180px, 1fr) auto;
    gap: 12px;
    align-items: center;
    padding: 12px 14px;
    border: 1px solid #f3c2c2;
    border-radius: 16px;
    background: #fff7f7;
  }

  .red-date-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    padding: 7px 11px;
    background: var(--red-date-strong);
    color: #fff;
    font-weight: 800;
  }

  @media print {
    body { background: #fff; }
    .no-print { display: none !important; }
    .ferie-shell { padding: 0; max-width: none; }
    .ferie-card {
      box-shadow: none;
      border: none;
      border-radius: 0;
      margin-bottom: 10px;
    }
  }

  .ferie-shell {
    --ink: #3e3027;
    --earth: #754729;
    --sage: #26594c;
    --line: #dedad2;
    --soft: #efece6;
    --muted: #71695f;
    --accent: var(--earth);
    --accent-2: #57321e;
    --green: var(--sage);
    color: var(--ink);
    max-width: 1680px;
    margin: auto;
    padding: 0 clamp(16px, 3vw, 56px) 28px;
    font: 14px/1.35 "Segoe UI", system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  body { margin: 0; background: #f9f7f2; }
  .ferie-card { background: white; border: 1px solid var(--line); border-radius: 16px; box-shadow: 0 4px 14px #4e391709; }
  .ferie-shell button { cursor: pointer; touch-action: manipulation; }
  .ferie-shell button:disabled { opacity: .6; cursor: default; }
  .ferie-shell :focus-visible { outline: 2px solid #337562; outline-offset: -2px; }
  .ferie-shell button:not(.button, .quick-code-btn) { border: 0; background: transparent; color: inherit; padding: 0; }
  .mast, .tools, .tool, .period, .date-nav, .arrows, .month-title, .month-title label,
  .density, .density button, .tabs, .filters, .bar, .departments, .find, .key, .key span, .group div, .week-nav {
    display: flex; align-items: center; gap: 8px;
  }
  .mast { gap: 18px; border-bottom: 1px solid var(--line); min-height: 76px; }
  .mast img { width: 66px; height: 66px; object-fit: contain; mix-blend-mode: multiply; }
  .mast h1 { font: 600 21px/1.1 Georgia, serif; margin: 0; padding-left: 18px; border-left: 1px solid #cfc5b9; }
  .mast .tools { margin-left: auto; }
  .sync { font-size: 13px; color: var(--muted); margin-right: 8px; }
  .ferie-shell button.tool, .find, .person {
    justify-content: center; background: #fff; padding: 0 13px; border-radius: 10px;
    border: 1px solid var(--line); min-height: 38px; font-size: 13px; font-weight: 600;
  }
  .ferie-shell button.tool:has(svg:only-child) { padding: 0 10px; }
  .ferie-shell button.tool:hover, .ferie-shell button.tool[aria-expanded=true] { background: #f0ece4; }
  .ferie-shell button.print { background: var(--sage); color: white; border-color: var(--sage); }
  .ferie-shell button.print:hover { background: #174437; }
  .period, .filters, .week-nav { justify-content: space-between; }
  .period { margin: 22px 0 18px; flex-wrap: wrap; }
  .date-nav { gap: 24px; }
  .month-title, .month-title input { font: 36px/1.2 Georgia, serif; letter-spacing: -.03em; }
  .month-title label { position: relative; gap: 4px; }
  .month-title select { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; font-size: 16px; }
  .month-title label:focus-within { outline: 2px solid var(--sage); }
  .month-title input { color: #94785e; width: 2.45em; background: transparent; border: 0; padding: 0; }
  .month-title input::-webkit-inner-spin-button { display: none; }
  .arrows { gap: 5px; }
  .density { background: #eae6de; padding: 3px; border-radius: 11px; gap: 2px; }
  .ferie-shell .density button, .ferie-shell .departments button, .ferie-shell .tabs button {
    border-radius: 8px; padding: 0 13px; min-height: 32px; font-size: 13px; font-weight: 600; color: #695f54;
  }
  .ferie-shell .density button[aria-pressed=true] { color: var(--ink); background: white; box-shadow: 0 1px 4px #40240e1a; }
  .bar, .admin-box, .legend-card { padding: 15px 18px; }
  .admin-box, .tabs, .legend-card { margin: 14px 0; }
  .tabs { flex-wrap: wrap; }
  .filters { width: 100%; }
  .departments { gap: 4px; }
  .ferie-shell .departments button:hover, .ferie-shell .tabs button:hover { background: var(--soft); }
  .ferie-shell .departments button[aria-pressed=true], .ferie-shell .tabs button[aria-pressed=true] { background: var(--ink); color: white; }
  .find { color: var(--muted); background: #fbfaf8; min-width: 0; }
  .find input { border: none; background: transparent; min-width: 0; width: 190px; color: var(--ink); font-weight: 400; }
  .find:focus-within { border-color: var(--sage); }
  .find input:focus { outline: 0; }
  .planner { overflow: hidden; }
  .key { flex-wrap: wrap; padding: 0 20px 14px; gap: 8px 18px; font-size: 12px; color: #5b554f; }
  .key span { gap: 6px; }
  .key b, .personal b { display: grid; place-items: center; font-size: 11px; border-radius: 5px; min-width: 21px; height: 21px; }
  .key b.blocked { border: 1px solid #edada7; }
  .scroll {
    position: relative; overflow: auto; max-height: max(66dvh, 300px);
    --name: 186px; --unit: 46px; --row: 49px; container-type: inline-size;
  }
  .compact .scroll { --unit: 30px; --row: 36px; --name: 172px; }
  .plan { border-spacing: 0; width: 100%; text-align: center; font-size: 13px; }
  .plan th, .plan td { padding: 0; border-top: 1px solid var(--soft); background: white; }
  .plan td, .plan thead th:not(.frozen) { min-width: var(--unit); border-left: 1px solid var(--soft); }
  .plan .frozen, .group div { position: sticky; left: 0; width: var(--name); min-width: var(--name); max-width: var(--name); text-align: left; padding: 0 14px; z-index: 2; overflow-wrap: anywhere; }
  .plan .frozen { font-weight: 600; box-shadow: 1px 0 #e1dcd3; }
  .plan thead th { position: sticky; top: 0; z-index: 3; background: #fcfbf8; padding: 7px 0; }
  .plan thead .frozen { z-index: 4; color: var(--muted); }
  .plan small, .personal small { color: var(--muted); font-weight: 500; display: block; font-size: 11px; }
  .plan .monday { border-left-color: #d3cbbe; }
  .plan thead span, .personal button span { display: grid; place-items: center; margin: 2px auto 0; width: 24px; height: 24px; border-radius: 50%; font-weight: 650; }
  .plan .today span, .personal .today span { background: #a44c27; color: white; }
  .plan td.today { box-shadow: inset 1px 0 #cd895f, inset -1px 0 #cd895f; background-color: #fffbf3; }
  .plan .group th { background: #f3efe7; color: #694328; }
  .group div { min-height: 32px; font-size: 13px; font-weight: 700; }
  .group span { font-size: 11px; color: #6a5946; background: #e8dfd0; border-radius: 8px; padding: 0 5px; }
  .plan td { height: var(--row); padding: 3px 2px; }
  .ferie-shell button.day { position: relative; display: block; width: 100%; height: calc(var(--row) - 6px); border-radius: 6px; font-size: 12px; font-weight: 700; }
  .plan td.rest, .key b.rest, .personal button.rest {
    background-image: repeating-linear-gradient(135deg,#ebe8e1 0 1px,transparent 1px 5px);
    background-color: #f7f5f0;
  }
  .plan .blocked, .plan td.blocked, .key .blocked, .personal button.blocked { background-color: #fff0ee; }
  .plan thead .blocked, .plan .blocked small, .personal button.blocked { color: #a12e28; }
  .plan thead .blocked, .personal button.blocked { box-shadow: inset 0 3px #d06960; }
  .ferie-shell .code-F, .ferie-shell button.day.code-F { background: #30765f; color: white; }
  .ferie-shell .code-P, .ferie-shell button.day.code-P { background: #d9eafb; color: #184e89; }
  .ferie-shell .code-M, .ferie-shell button.day.code-M { background: #ffded7; color: #9c3220; }
  .ferie-shell .code-R, .ferie-shell button.day.code-R { background: #f6e5bb; color: #785311; }
  .ferie-shell .code-AS, .ferie-shell button.day.code-AS { background: #ebe2f6; color: #623791; }
  .ferie-shell button.day.join-left { border-top-left-radius: 0; border-bottom-left-radius: 0; }
  .ferie-shell button.day.join-right { border-top-right-radius: 0; border-bottom-right-radius: 0; }
  .plan td:has(.join-left) { padding-left: 0; }
  .ferie-shell button.day.join-left::before { content: ""; position: absolute; inset: 0 auto 0 -1px; width: 1px; background: inherit; }
  .plan td:has(.join-right) { padding-right: 0; }
  .dot { display: block; border-radius: 50%; width: 7px; height: 7px; background: #52398d; box-shadow: 0 0 0 1px white; }
  button .dot { position: absolute; top: 3px; right: 3px; }
  .day:hover, .personal button:hover { outline: 2px solid #aa7645; outline-offset: -1px; }
  .plan tbody tr:hover .frozen { background: #f8f6f1; }
  .quick-code-btn.active { outline: 2px solid var(--sage); }
  .quick-code-btn.code-empty { background: #fff; color: var(--text); }
  .editor-modal { width: min(100%, 600px); }
  .empty-state .tool { margin: 12px auto; }

  @media (max-width: 860px) {
    .range-row, .summary-grid, .red-date-form, .red-date-row { grid-template-columns: 1fr; }
    .quick-code-grid { grid-template-columns: repeat(3, 1fr); }
    .date-nav { gap: 8px; }
    .period { gap: 12px; }
    .actions { margin-left: auto; }
  }
  @media (max-width: 700px) {
    .ferie-shell { padding: 0 10px 24px; }
    .mast { min-height: 56px; gap: 10px; }
    .mast img { width: 49px; height: 49px; }
    .mast h1 { font-size: 19px; padding-left: 10px; }
    .tools { gap: 5px; }
    .mast .tools { flex-wrap: wrap; justify-content: flex-end; }
    .sync { display: none; }
    .mobile-status { font-size: 13px; color: var(--sage); padding: 8px 0; }
    .ferie-shell button.tool { font-size: 12px; min-height: 38px; padding: 0 9px; gap: 5px; }
    .ferie-shell button.tool:has(svg:only-child) { padding: 0 9px; }
    .period { margin: 12px 0; gap: 10px; }
    .date-nav, .actions, .filters { width: 100%; justify-content: space-between; }
    .arrows { gap: 3px; }
    .month-title, .month-title input { font-size: clamp(20px, 6.5vw, 29px); }
    .month-title, .month-title label { gap: 3px; }
    .month-title input { width: 2.2em; }
    .density { margin-right: auto; }
    .ferie-shell .density button { padding: 0 9px; gap: 5px; font-size: 12px; min-height: 34px; }
    .planner { border-radius: 12px; }
    .bar { padding: 8px; }
    .filters { flex-wrap: wrap; gap: 8px; }
    .departments { width: 100%; }
    .ferie-shell .departments button, .ferie-shell .tabs button { flex: 1; min-height: 36px; padding: 0 5px; font-size: 13px; }
    .person, .find { width: 100%; height: 40px; font-size: 16px; }
    .person { min-width: 0; color: var(--ink); }
    .find input { width: 100%; }
    .find input::placeholder { font-size: 14px; }
    .key { display: none; padding: 5px 10px 12px; gap: 7px 12px; }
    .key.expanded { display: flex; }
    .ferie-shell .scroll {
      --name: clamp(95px, 29vw, 150px); --row: 44px;
      scroll-snap-type: x mandatory; scroll-padding-inline-start: var(--name); max-height: 70dvh;
    }
    .plan { table-layout: auto; width: auto; }
    .plan td, .plan thead th:not(.frozen) {
      --col: calc((100cqw - var(--name)) / 7);
      min-width: var(--col); width: var(--col); max-width: var(--col);
    }
    .plan thead th:not(.frozen) { scroll-snap-align: start; }
    .plan .frozen, .group div { padding: 0 7px; }
    .group div { gap: 5px; font-size: 12px; }
    .plan thead th { padding: 4px 0; }
    .ferie-shell .week-nav button { width: 48%; height: 36px; border: 1px solid var(--line); background: white; border-radius: 9px; display: grid; place-items: center; }
    .ferie-shell button.pick-name { width: 100%; min-height: 44px; font-weight: 600; text-align: left; font-size: 12px; line-height: 1.25; color: var(--sage); overflow-wrap: anywhere; }
    .plan small { font-size: 11px; }
    .find input { font-size: 16px; }
    .ferie-shell button.pick-name { font-size: 13px; }
    .personal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; padding: 0 7px 10px; }
    .personal small { text-align: center; padding: 8px 0; }
    .ferie-shell .personal button { position: relative; border-radius: 8px; border: 1px solid var(--soft); min-height: 59px; display: grid; place-items: center; }
    .personal b { margin-bottom: 4px; }
    .personal b.code-empty { background: transparent; }
    .editor-overlay { padding: 8px; align-items: flex-end; }
    .editor-modal { max-height: 92dvh; padding: 15px; border-radius: 18px; }
    .input, .select, .textarea, .admin-input { font-size: 16px; }
    .group div svg { flex-shrink: 0; }
  }
  @media (max-width: 368px) {
    .ferie-shell { padding-inline: 5px; }
    .month-title, .month-title input { font-size: 19px; }
    .plan small { font-size: 10px; }
    .density svg, .group svg, .month-title svg { display: none; }
    .ferie-shell .scroll { --name: 89px; }
    .ferie-shell .departments button { font-size: 12px; }
    .group div { padding: 0 5px; }
  }
  @media print {
    .scroll { max-height: none; overflow: visible; }
    .ferie-shell .scroll { --name: 120px; --unit: 20px; }
    .plan, .personal { print-color-adjust: exact; }
  }
`

function fmtDateKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getMonthDays(year, monthIndex) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  return Array.from({ length: daysInMonth }, (_, i) => new Date(year, monthIndex, i + 1))
}

function makeEntryKey(employeeId, dateKey) {
  return `${employeeId}|${dateKey}`
}

function normalizeCode(code) {
  const value = String(code || '').trim().toUpperCase()
  if (!value) return ''
  if (value === 'PER') return 'P'
  return value
}

function getCodeClass(code) {
  const normalized = normalizeCode(code)
  if (!normalized) return 'code-empty'
  return `code-${normalized}`
}

function getCodeLabel(code) {
  const normalized = normalizeCode(code)
  return CODE_LABELS[normalized] || 'Nessuna'
}


function normalizeRestDay(value) {
  if (value === '' || value === null || value === undefined) return null
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 6) return null
  return parsed
}

function getRestDayLabel(value) {
  const day = normalizeRestDay(value)
  return day === null ? 'Nessuno' : WEEKDAYS[day]
}

function getEffectiveRestDay(employee, dateLike) {
  if (!dateLike) return null
  const dateKey = typeof dateLike === 'string' ? dateLike : fmtDateKey(dateLike)
  if (!dateKey) return null

  // Regola storica a tre periodi:
  // 1) fino al 10/05/2026: chiusura standard di lunedì
  // 2) 11/05/2026 - 15/09/2026: riposo standard assegnato al singolo dipendente
  // 3) dal 16/09/2026 compreso: chiusura standard di mercoledì
  if (dateKey < REST_DAY_SWITCH_DATE) return LEGACY_CLOSED_WEEKDAY
  if (dateKey < STANDARD_CLOSURE_SWITCH_DATE) return normalizeRestDay(employee?.standard_rest_day)
  return STANDARD_CLOSED_WEEKDAY
}

function getEffectiveRestDayDescription(employee, dateLike) {
  if (!dateLike) return ''
  const dateKey = typeof dateLike === 'string' ? dateLike : fmtDateKey(dateLike)
  const restDay = getEffectiveRestDay(employee, dateKey)
  if (restDay === null) return ''

  if (dateKey < REST_DAY_SWITCH_DATE) {
    return `giorno di chiusura standard (${getRestDayLabel(restDay)})`
  }
  if (dateKey < STANDARD_CLOSURE_SWITCH_DATE) {
    return `giorno di riposo standard del dipendente (${getRestDayLabel(restDay)})`
  }
  return `giorno di chiusura standard (${getRestDayLabel(restDay)})`
}

function isEmployeeRestDay(employee, date) {
  const restDay = getEffectiveRestDay(employee, date)
  return restDay !== null && restDay === date.getDay()
}

function isDateKeyOnEmployeeRestDay(employee, dateKey) {
  const restDay = getEffectiveRestDay(employee, dateKey)
  if (restDay === null || !dateKey) return false
  const date = new Date(`${dateKey}T00:00:00`)
  if (Number.isNaN(date.getTime())) return false
  return date.getDay() === restDay
}

function getDateKeysInRange(startKey, endKey) {
  if (!startKey) return []
  const effectiveEnd = endKey || startKey
  const start = new Date(`${startKey}T00:00:00`)
  const end = new Date(`${effectiveEnd}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return []
  const keys = []
  const cursor = new Date(start)
  while (cursor <= end) {
    keys.push(fmtDateKey(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return keys
}

function formatItalianDateKey(dateKey) {
  if (!dateKey) return ''
  const date = new Date(`${dateKey}T00:00:00`)
  if (Number.isNaN(date.getTime())) return dateKey
  return new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}

function buildClient() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) return null
  try {
    return createClient(url, key)
  } catch {
    return null
  }
}

function runSelfTests() {
  const tests = [
    ['fmtDateKey', fmtDateKey(new Date(2026, 5, 3)) === '2026-06-03'],
    ['getMonthDays febbraio 2026', getMonthDays(2026, 1).length === 28],
    ['makeEntryKey', makeEntryKey('a', '2026-06-03') === 'a|2026-06-03'],
    ['normalizeCode PER->P', normalizeCode('PER') === 'P'],
    ['normalizeCode vuoto', normalizeCode('') === ''],
    ['normalizeRestDay', normalizeRestDay('3') === 3],
    ['getRestDayLabel', getRestDayLabel(1) === 'Lun'],
    ['isDateKeyOnEmployeeRestDay dopo switch', isDateKeyOnEmployeeRestDay({ standard_rest_day: 1 }, '2026-05-11') === true],
    ['legacy monday before switch', isDateKeyOnEmployeeRestDay({ standard_rest_day: 3 }, '2026-03-03') === false],
    ['legacy monday counts as rest before switch', isDateKeyOnEmployeeRestDay({ standard_rest_day: 3 }, '2026-03-02') === true],
    ['riposo individuale valido fino al 15 settembre', isDateKeyOnEmployeeRestDay({ standard_rest_day: 2 }, '2026-09-15') === true],
    ['dal 16 settembre mercoledi chiusura standard', isDateKeyOnEmployeeRestDay({ standard_rest_day: 2 }, '2026-09-16') === true],
    ['dal 16 settembre il vecchio riposo individuale non si applica', isDateKeyOnEmployeeRestDay({ standard_rest_day: 2 }, '2026-09-22') === false],
    ['dal 16 settembre mercoledi resta chiusura anche con vecchio riposo diverso', isDateKeyOnEmployeeRestDay({ standard_rest_day: 5 }, '2026-09-23') === true],
    ['red date range singola', getDateKeysInRange('2026-12-24', '2026-12-24').length === 1],
    ['red date range multipla', getDateKeysInRange('2026-12-24', '2026-12-26').length === 3],
  ]
  const failed = tests.filter(([, ok]) => !ok)
  if (failed.length) console.error('Self-tests falliti:', failed)
}

function parseNumber(value) {
  if (value === null || value === undefined || value === '') return 0
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function balanceDraftFromRow(row) {
  return {
    vacation_previous_balance: row?.vacation_previous_balance ?? '',
    vacation_annual_projection: row?.vacation_annual_projection ?? '',
    permission_previous_balance: row?.permission_previous_balance ?? '',
    permission_annual_projection: row?.permission_annual_projection ?? '',
    notes: row?.notes ?? '',
  }
}

function patchEntriesMap(current, keys, nextValue) {
  const copy = { ...current }
  for (const key of keys) {
    if (!nextValue.code && !nextValue.note) delete copy[key]
    else copy[key] = { code: nextValue.code || '', note: nextValue.note || '' }
  }
  return copy
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function buildPrintHtml({ monthLabel, grouped, monthDays, entries, redDatesByDate, includeNotes }) {
  const noteRows = []
  const tables = DEPARTMENTS.map((department) => {
    const employees = grouped[department] || []
    if (!employees.length) return ''
    const head = monthDays.map((date) => {
      const dateKey = fmtDateKey(date)
      const redClass = redDatesByDate?.[dateKey] ? ' class="red-date-head"' : ''
      return `<th${redClass}>${date.getDate()}<br><span>${WEEKDAYS[date.getDay()]}</span></th>`
    }).join('')

    const body = employees.map((employee) => {
      const name = escapeHtml(employee.name)
      const cells = monthDays.map((date) => {
        const dateKey = fmtDateKey(date)
        const entry = entries[makeEntryKey(employee.id, dateKey)] || EMPTY_ENTRY
          const text = escapeHtml(entry.code || '')
        if (entry.note) {
          noteRows.push({
            employee: employee.name,
            date: `${date.getDate()} ${monthLabel}`,
            note: entry.note,
          })
        }
        const classNames = []
        if (isEmployeeRestDay(employee, date)) classNames.push('rest-day')
        if (redDatesByDate?.[dateKey]) classNames.push('red-date')
        if (entry.code) classNames.push(`code-${String(entry.code).toLowerCase()}`)
        const mergedClass = classNames.length ? ` class="${classNames.join(' ')}"` : ''
        return `<td${mergedClass}>${text}</td>`
      }).join('')
      return `<tr><td class="name">${name}</td>${cells}</tr>`
    }).join('')

    return `
      <section class="print-section">
        <h2>${escapeHtml(department)}</h2>
        <table>
          <thead>
            <tr>
              <th class="name">Dipendente</th>
              ${head}
            </tr>
          </thead>
          <tbody>
            ${body}
          </tbody>
        </table>
      </section>
    `
  }).join('')

  const notesBlock = includeNotes && noteRows.length
    ? `
      <section class="notes-section">
        <h3>Note del mese</h3>
        <ul>
          ${noteRows.map((row) => `<li><strong>${escapeHtml(row.employee)}</strong> · ${escapeHtml(row.date)} · ${escapeHtml(row.note)}</li>`).join('')}
        </ul>
      </section>
    `
    : ''

  return `
    <!doctype html>
    <html lang="it">
      <head>
        <meta charset="utf-8" />
        <title>Stampa ${escapeHtml(monthLabel)}</title>
        <style>
          body { font-family: Arial, Helvetica, sans-serif; margin: 18px; color: #222; }
          .topbar { display: flex; justify-content: space-between; gap: 12px; align-items: center; margin-bottom: 14px; }
          .topbar-actions { display: flex; gap: 10px; }
          .top-btn { border: 1px solid #d6d1c9; background: #f6f1e8; border-radius: 999px; padding: 8px 14px; font-weight: 700; cursor: pointer; }
          h1 { margin: 0; font-size: 28px; }
          h2 { margin: 18px 0 10px; font-size: 20px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 18px; table-layout: fixed; }
          th, td { border: 1px solid #d6d1c9; padding: 6px; text-align: center; font-size: 11px; }
          th.name, td.name { text-align: left; width: 180px; font-weight: 700; }
          th span { color: #777; font-size: 10px; font-weight: 400; }
          html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .rest-day { background: #f8f0df; }
          th.red-date-head { background: #dc2626 !important; color: #fff !important; border-color: #991b1b !important; }
          th.red-date-head span { color: #fff !important; }
          td.red-date { background: #fee2e2 !important; box-shadow: inset 3px 0 0 #ef4444, inset -3px 0 0 #ef4444; }
          td.code-f { background: #22c55e !important; color: #fff; font-weight: 800; border-color: #15803d; }
          td.code-p { background: #d7f0fb !important; color: #0c6f8e; font-weight: 800; border-color: #8ed7ef; }
          td.code-m { background: #fde0df !important; color: #af2c2c; font-weight: 800; border-color: #f4b3b1; }
          td.code-r { background: #daf5e2 !important; color: #1f7a43; font-weight: 800; border-color: #9ddeaf; }
          td.code-as { background: #ede0fd !important; color: #7a3cc2; font-weight: 800; border-color: #d2b7fb; }
          .notes-section { margin-top: 26px; }
          ul { padding-left: 20px; }
          li { margin-bottom: 6px; line-height: 1.4; }
          @page { size: landscape; margin: 12mm; }
          @media print { .topbar-actions { display: none; } }
        </style>
      </head>
      <body>
        <div class="topbar">
          <h1>PIANO FERIE · ${escapeHtml(monthLabel)}</h1>
          <div class="topbar-actions">
            <button class="top-btn" onclick="window.print()">Stampa / Salva PDF</button>
          </div>
        </div>
        ${Object.keys(redDatesByDate || {}).some((dateKey) => monthDays.some((date) => fmtDateKey(date) === dateKey)) ? '<div style="margin:0 0 12px;padding:8px 12px;border:1px solid #fca5a5;background:#fee2e2;color:#991b1b;border-radius:10px;font-size:12px;font-weight:700;">DATA ROSSA · ferie e permessi normalmente non richiedibili</div>' : ''}
        ${tables}
        ${notesBlock}
      </body>
    </html>
  `
}

function titleCase(name) {
  return name[0] + name.slice(1).toLowerCase()
}

function dayLabel(employee, dateLabel, entry, rest, red) {
  return [employee.name, dateLabel, entry.code && getCodeLabel(entry.code),
    rest && 'Riposo standard', red && 'Data rossa', entry.note && 'Nota presente'].filter(Boolean).join(', ')
}

const ICONS = {
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  refresh: 'M20 6v5h-5M4 18v-5h5M4 9a8 8 0 0 1 15-1l1 3M4 13l1 3a8 8 0 0 0 15-1',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  exit: 'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5',
  print: 'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
  grid: 'M3 4h18v16H3zM3 10h18M3 15h18M9 4v16M15 4v16',
  detail: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15h3',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',
  CUCINA: 'M6 17v-4a4 4 0 0 1 1-8 6 6 0 0 1 10 0 4 4 0 0 1 1 8v8H6zM6 17h12',
  SALA: 'M3 3v6a3 3 0 0 0 6 0V3M6 3v18M19 21V3c-3 1-5 5-5 11h5',
  PIZZERIA: 'M3 21 9 3a15 15 0 0 1 12 12L3 21zM8 7a11 11 0 0 1 9 9M10 12h.2M12 15h.2',
}

function Icon({ name }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
}


export default function App() {
  const now = new Date()
  const [client] = useState(() => buildClient())
  const [year, setYear] = useState(now.getFullYear())
  const [monthIndex, setMonthIndex] = useState(now.getMonth())
  const [employees, setEmployees] = useState([])
  const [yearEntries, setYearEntries] = useState({})
  const [balanceRowsByEmployee, setBalanceRowsByEmployee] = useState({})
  const [balanceDrafts, setBalanceDrafts] = useState({})
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [status, setStatus] = useState('In attesa')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('TUTTI')
  const [showAdminBox, setShowAdminBox] = useState(false)
  const [activeAdminView, setActiveAdminView] = useState('calendar')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [compactView, setCompactView] = useState(true)
  const [logoVisible, setLogoVisible] = useState(true)
  const [editorState, setEditorState] = useState(null)
  const [viewState, setViewState] = useState(null)
  const [employeeModal, setEmployeeModal] = useState(null)
  const [showOnlyAnomalies, setShowOnlyAnomalies] = useState(false)
  const [redDates, setRedDates] = useState([])
  const [redDateDraft, setRedDateDraft] = useState({ start_date: '', end_date: '', label: '' })

  const monthDays = useMemo(() => getMonthDays(year, monthIndex), [year, monthIndex])
  const monthDateSet = useMemo(() => new Set(monthDays.map((date) => fmtDateKey(date))), [monthDays])
  const redDatesByDate = useMemo(() => {
    const map = {}
    for (const row of redDates) {
      if (row?.active !== false && row?.red_date) map[row.red_date] = row
    }
    return map
  }, [redDates])

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase()
    return employees.filter((employee) => {
      const okDepartment = departmentFilter === 'TUTTI' || employee.department === departmentFilter
      const okSearch = !query || employee.name.toLowerCase().includes(query)
      return employee.active !== false && okDepartment && okSearch
    })
  }, [employees, search, departmentFilter])

  const grouped = useMemo(() => {
    const map = { CUCINA: [], SALA: [], PIZZERIA: [] }
    for (const employee of filteredEmployees) {
      const dep = DEPARTMENTS.includes(employee.department) ? employee.department : 'SALA'
      map[dep].push(employee)
    }
    for (const dep of DEPARTMENTS) {
      map[dep].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name))
    }
    return map
  }, [filteredEmployees])

  const allGrouped = useMemo(() => {
    const map = { CUCINA: [], SALA: [], PIZZERIA: [] }
    for (const employee of employees.filter((row) => row.active !== false)) {
      const dep = DEPARTMENTS.includes(employee.department) ? employee.department : 'SALA'
      map[dep].push(employee)
    }
    for (const dep of DEPARTMENTS) {
      map[dep].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name))
    }
    return map
  }, [employees])

  const countersByEmployee = useMemo(() => {
    const counters = {}
    const employeesById = {}
    for (const employee of employees) {
      employeesById[employee.id] = employee
      counters[employee.id] = {
        vacationMonth: 0,
        vacationYear: 0,
        permissionMonth: 0,
        permissionYear: 0,
      }
    }

    Object.entries(yearEntries).forEach(([key, entry]) => {
      const [employeeId, dateKey] = key.split('|')
      if (!counters[employeeId]) {
        counters[employeeId] = {
          vacationMonth: 0,
          vacationYear: 0,
          permissionMonth: 0,
          permissionYear: 0,
        }
      }
      const employee = employeesById[employeeId]
      const code = normalizeCode(entry.code)
      const inMonth = monthDateSet.has(dateKey)
      const isRestDay = isDateKeyOnEmployeeRestDay(employee, dateKey)
      if (code === 'F' && !isRestDay) {
        counters[employeeId].vacationYear += 1
        if (inMonth) counters[employeeId].vacationMonth += 1
      }
      if (code === 'P') {
        counters[employeeId].permissionYear += 1
        if (inMonth) counters[employeeId].permissionMonth += 1
      }
    })

    return counters
  }, [employees, yearEntries, monthDateSet])

  const balancesTableRows = useMemo(() => {
    return employees
      .filter((employee) => employee.active !== false)
      .map((employee) => {
        const draft = balanceDrafts[employee.id] || EMPTY_BALANCE
        const counters = countersByEmployee[employee.id] || {
          vacationMonth: 0,
          vacationYear: 0,
          permissionMonth: 0,
          permissionYear: 0,
        }
        const vacationRemaining =
          parseNumber(draft.vacation_previous_balance) +
          parseNumber(draft.vacation_annual_projection) -
          counters.vacationYear
        const permissionRemaining =
          parseNumber(draft.permission_previous_balance) +
          parseNumber(draft.permission_annual_projection) -
          counters.permissionYear

        const missingManual =
          String(draft.vacation_previous_balance) === '' &&
          String(draft.vacation_annual_projection) === '' &&
          String(draft.permission_previous_balance) === '' &&
          String(draft.permission_annual_projection) === ''

        const anomaly = missingManual || vacationRemaining < 0 || permissionRemaining < 0

        return {
          employee,
          draft,
          counters,
          vacationRemaining,
          permissionRemaining,
          anomaly,
          missingManual,
        }
      })
      .filter((row) => {
        if (departmentFilter !== 'TUTTI' && row.employee.department !== departmentFilter) return false
        const query = search.trim().toLowerCase()
        if (query && !row.employee.name.toLowerCase().includes(query)) return false
        if (showOnlyAnomalies && !row.anomaly) return false
        return true
      })
      .sort((a, b) => {
        if (a.employee.department !== b.employee.department) return a.employee.department.localeCompare(b.employee.department)
        return (a.employee.sort_order ?? 0) - (b.employee.sort_order ?? 0) || a.employee.name.localeCompare(b.employee.name)
      })
  }, [employees, balanceDrafts, countersByEmployee, departmentFilter, search, showOnlyAnomalies])

  useEffect(() => {
    runSelfTests()
  }, [])

  useEffect(() => {
    if (!client) {
      setError('Variabili ambiente mancanti. Controlla VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY in Netlify.')
      setStatus('Configurazione mancante')
      return
    }

    let mounted = true

    async function initAuth() {
      try {
        const { data, error: sessionError } = await client.auth.getSession()
        if (sessionError) throw sessionError
        if (!mounted) return
        setSession(data?.session ?? null)
      } catch (err) {
        if (!mounted) return
        setError(err.message || 'Errore di inizializzazione')
        setStatus('Errore')
      }
    }

    initAuth()

    const { data: listener } = client.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
    })

    return () => {
      mounted = false
      listener?.subscription?.unsubscribe?.()
    }
  }, [client])

  useEffect(() => {
    if (!client) return
    let cancelled = false

    async function loadAllYearData() {
      setLoading(true)
      setError('')
      try {
        const yearStart = `${year}-01-01`
        const yearEnd = `${year}-12-31`

        const [
          { data: employeeRows, error: employeeError },
          { data: entryRows, error: entryError },
          { data: balanceRows, error: balanceError },
          { data: redDateRows, error: redDateError },
        ] = await Promise.all([
          client.from('employees').select('id,name,department,sort_order,active,standard_rest_day').order('department').order('sort_order').order('name'),
          client.from('vacation_entries').select('employee_id,entry_date,code,note').gte('entry_date', yearStart).lte('entry_date', yearEnd),
          client.from('employee_year_balances').select('*').eq('year', year),
          client.from('red_dates').select('id,red_date,label,active').gte('red_date', yearStart).lte('red_date', yearEnd).order('red_date'),
        ])

        if (employeeError) throw employeeError
        if (entryError) throw entryError
        if (balanceError) throw balanceError
        if (redDateError) throw redDateError

        const nextEntries = {}
        for (const row of entryRows || []) {
          nextEntries[makeEntryKey(row.employee_id, row.entry_date)] = {
            code: normalizeCode(row.code),
            note: String(row.note || ''),
          }
        }

        const balancesMap = {}
        for (const row of balanceRows || []) {
          balancesMap[row.employee_id] = row
        }

        const nextDrafts = {}
        for (const employee of employeeRows || []) {
          nextDrafts[employee.id] = balanceDraftFromRow(balancesMap[employee.id])
        }

        if (cancelled) return
        setEmployees(employeeRows || [])
        setYearEntries(nextEntries)
        setBalanceRowsByEmployee(balancesMap)
        setBalanceDrafts(nextDrafts)
        setRedDates(redDateRows || [])
        setStatus(session ? 'Dati aggiornati' : 'Visualizzazione dipendenti')
      } catch (err) {
        if (cancelled) return
        setError(err.message || 'Errore nel caricamento dati')
        setStatus('Errore')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadAllYearData()

    return () => {
      cancelled = true
    }
  }, [client, year, session])

  useEffect(() => {
    if (!client) return
    let cancelled = false

    async function checkAdmin() {
      if (!session?.user?.id) {
        if (!cancelled) {
          setIsAdmin(false)
          setActiveAdminView('calendar')
          setStatus('Visualizzazione dipendenti')
        }
        return
      }

      try {
        const { data: profileRow, error: profileError } = await client
          .from('admin_profiles')
          .select('user_id,role')
          .eq('user_id', session.user.id)
          .maybeSingle()
        if (profileError) throw profileError
        if (cancelled) return
        const admin = Boolean(profileRow?.user_id)
        setIsAdmin(admin)
        setStatus(admin ? 'Connesso come amministratore' : 'Visualizzazione dipendenti')
      } catch (err) {
        if (cancelled) return
        setError(err.message || 'Errore nel controllo admin')
      }
    }

    checkAdmin()

    return () => {
      cancelled = true
    }
  }, [client, session])

  async function handleLogin(event) {
    event.preventDefault()
    if (!client) return
    setSaving(true)
    setError('')
    try {
      const { error: signInError } = await client.auth.signInWithPassword({ email, password })
      if (signInError) throw signInError
      setShowAdminBox(false)
      setPassword('')
    } catch (err) {
      setError(err.message || 'Login non riuscito')
    } finally {
      setSaving(false)
    }
  }

  async function handleLogout() {
    if (!client) return
    setSaving(true)
    setError('')
    try {
      const { error: signOutError } = await client.auth.signOut()
      if (signOutError) throw signOutError
      setIsAdmin(false)
      setActiveAdminView('calendar')
      setStatus('Visualizzazione dipendenti')
    } catch (err) {
      setError(err.message || 'Logout non riuscito')
    } finally {
      setSaving(false)
    }
  }

  function getEntry(employeeId, dateKey) {
    return yearEntries[makeEntryKey(employeeId, dateKey)] || EMPTY_ENTRY
  }

  function getEmployeeCounters(employeeId) {
    return countersByEmployee[employeeId] || {
      vacationMonth: 0,
      vacationYear: 0,
      permissionMonth: 0,
      permissionYear: 0,
    }
  }

  function getEmployeeSummary(employeeId) {
    const draft = balanceDrafts[employeeId] || EMPTY_BALANCE
    const counters = getEmployeeCounters(employeeId)
    return {
      vacationMonth: counters.vacationMonth,
      vacationYear: counters.vacationYear,
      vacationRemaining:
        parseNumber(draft.vacation_previous_balance) +
        parseNumber(draft.vacation_annual_projection) -
        counters.vacationYear,
      permissionMonth: counters.permissionMonth,
      permissionYear: counters.permissionYear,
      permissionRemaining:
        parseNumber(draft.permission_previous_balance) +
        parseNumber(draft.permission_annual_projection) -
        counters.permissionYear,
    }
  }

  function collectDateKeysForRange(startKey, endKey, employee) {
    const single = startKey === endKey
    return monthDays
      .filter((date) => {
        const key = fmtDateKey(date)
        if (key < startKey || key > endKey) return false
        const effectiveRestDay = getEffectiveRestDay(employee, key)
        if (!single && effectiveRestDay !== null && date.getDay() === effectiveRestDay) return false
        return true
      })
      .map((date) => fmtDateKey(date))
  }

  async function saveEditor() {
    if (!client || !isAdmin || !editorState) return

    const code = normalizeCode(editorState.code) || null
    const note = String(editorState.note || '').trim() || null
    const targetDateKeys = collectDateKeysForRange(editorState.dateKey, editorState.applyUntil || editorState.dateKey, { standard_rest_day: editorState.standard_rest_day })
    const entryKeys = targetDateKeys.map((dateKey) => makeEntryKey(editorState.employeeId, dateKey))
    const optimisticValue = { code: code || '', note: note || '' }
    const previousEntries = yearEntries

    setYearEntries((current) => patchEntriesMap(current, entryKeys, optimisticValue))
    setSaving(true)
    setError('')
    setStatus('Salvataggio in corso...')

    try {
      if (!targetDateKeys.length) {
        throw new Error('Nel range selezionato ricadono solo giorni di riposo/chiusura previsti: nessuna modifica da salvare.')
      }

      if (!code && !note) {
        const { error: deleteError } = await client
          .from('vacation_entries')
          .delete()
          .eq('employee_id', editorState.employeeId)
          .in('entry_date', targetDateKeys)
        if (deleteError) throw deleteError
      } else {
        const rows = targetDateKeys.map((dateKey) => ({
          employee_id: editorState.employeeId,
          entry_date: dateKey,
          code,
          note,
        }))
        const { error: upsertError } = await client
          .from('vacation_entries')
          .upsert(rows, { onConflict: 'employee_id,entry_date' })
        if (upsertError) throw upsertError
      }

      setEditorState(null)
      setStatus(targetDateKeys.length > 1 ? 'Modifica multipla salvata' : 'Modifica salvata')
    } catch (err) {
      setYearEntries(previousEntries)
      setError(err.message || 'Errore nel salvataggio')
      setStatus('Errore')
    } finally {
      setSaving(false)
    }
  }

  function isRedDate(dateLike) {
    const dateKey = typeof dateLike === 'string' ? dateLike : fmtDateKey(dateLike)
    return Boolean(redDatesByDate[dateKey])
  }

  function getRedDateInfo(dateLike) {
    const dateKey = typeof dateLike === 'string' ? dateLike : fmtDateKey(dateLike)
    return redDatesByDate[dateKey] || null
  }

  async function saveRedDateRange() {
    if (!client || !isAdmin) return
    const startKey = redDateDraft.start_date
    const endKey = redDateDraft.end_date || startKey
    const dateKeys = getDateKeysInRange(startKey, endKey)
    if (!dateKeys.length) {
      setError('Seleziona una data valida. La data finale non può precedere quella iniziale.')
      return
    }

    const label = String(redDateDraft.label || '').trim() || 'Ferie/permessi non richiedibili'
    setSaving(true)
    setError('')
    try {
      const rows = dateKeys.map((dateKey) => ({ red_date: dateKey, label, active: true }))
      const { data, error: upsertError } = await client
        .from('red_dates')
        .upsert(rows, { onConflict: 'red_date' })
        .select('id,red_date,label,active')
      if (upsertError) throw upsertError

      const merged = new Map(redDates.map((row) => [row.red_date, row]))
      for (const row of data || []) merged.set(row.red_date, row)
      const yearPrefix = `${year}-`
      setRedDates(Array.from(merged.values()).filter((row) => String(row.red_date).startsWith(yearPrefix)).sort((a, b) => a.red_date.localeCompare(b.red_date)))
      setRedDateDraft({ start_date: '', end_date: '', label: '' })
      setStatus(dateKeys.length > 1 ? `${dateKeys.length} date rosse salvate` : 'Data rossa salvata')
    } catch (err) {
      setError(err.message || 'Errore nel salvataggio delle date rosse')
      setStatus('Errore')
    } finally {
      setSaving(false)
    }
  }

  async function removeRedDate(row) {
    if (!client || !isAdmin || !row?.id) return
    if (!window.confirm(`Rimuovere la data rossa del ${formatItalianDateKey(row.red_date)}?`)) return
    setSaving(true)
    setError('')
    try {
      const { error: deleteError } = await client.from('red_dates').delete().eq('id', row.id)
      if (deleteError) throw deleteError
      setRedDates((current) => current.filter((item) => item.id !== row.id))
      setStatus('Data rossa rimossa')
    } catch (err) {
      setError(err.message || 'Errore nella rimozione della data rossa')
      setStatus('Errore')
    } finally {
      setSaving(false)
    }
  }

  function openEditor(employee, date) {
    const dateKey = fmtDateKey(date)
    const entry = getEntry(employee.id, dateKey)
    setEditorState({
      employeeId: employee.id,
      employeeName: employee.name,
      dateKey,
      dateLabel: `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[monthIndex]} ${year}`,
      code: entry.code || '',
      note: entry.note || '',
      applyUntil: dateKey,
      standard_rest_day: employee.standard_rest_day ?? '',
      isRedDate: isRedDate(dateKey),
      redDateLabel: getRedDateInfo(dateKey)?.label || '',
    })
  }

  function openViewer(employee, date) {
    const dateKey = fmtDateKey(date)
    const entry = getEntry(employee.id, dateKey)
    setViewState({
      employeeName: employee.name,
      dateLabel: `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[monthIndex]} ${year}`,
      code: entry.code || '',
      note: entry.note || '',
      isStandardRestDay: isEmployeeRestDay(employee, date),
      standardRestDayLabel: getRestDayLabel(getEffectiveRestDay(employee, dateKey)),
      standardRestDayDescription: getEffectiveRestDayDescription(employee, dateKey),
      isRedDate: isRedDate(dateKey),
      redDateLabel: getRedDateInfo(dateKey)?.label || '',
    })
  }

  function clearEditor() {
    if (!editorState) return
    setEditorState({ ...editorState, code: '', note: '', applyUntil: editorState.dateKey })
  }

  async function saveEmployee() {
    if (!client || !isAdmin || !employeeModal) return
    const payload = {
      id: employeeModal.id || undefined,
      name: String(employeeModal.name || '').trim(),
      department: employeeModal.department,
      sort_order: parseNumber(employeeModal.sort_order),
      active: Boolean(employeeModal.active),
      standard_rest_day: normalizeRestDay(employeeModal.standard_rest_day),
    }

    if (!payload.name) {
      setError('Il nome del dipendente è obbligatorio.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const { error: employeeError } = await client.from('employees').upsert(payload)
      if (employeeError) throw employeeError
      setEmployeeModal(null)
      setStatus('Dipendente salvato')
      await reloadEmployeesOnly()
    } catch (err) {
      setError(err.message || 'Errore nel salvataggio del dipendente')
    } finally {
      setSaving(false)
    }
  }

  async function reloadEmployeesOnly() {
    if (!client) return
    const { data, error: employeeError } = await client
      .from('employees')
      .select('id,name,department,sort_order,active')
      .order('department')
      .order('sort_order')
      .order('name')
    if (employeeError) throw employeeError
    setEmployees(data || [])
  }

  async function toggleEmployeeActive(employee) {
    if (!client || !isAdmin) return
    setSaving(true)
    setError('')
    try {
      const { error: employeeError } = await client
        .from('employees')
        .update({ active: !employee.active })
        .eq('id', employee.id)
      if (employeeError) throw employeeError
      setEmployees((current) =>
        current.map((row) => (row.id === employee.id ? { ...row, active: !row.active } : row)),
      )
      setStatus(employee.active ? 'Dipendente disattivato' : 'Dipendente riattivato')
    } catch (err) {
      setError(err.message || 'Errore nell’aggiornamento del dipendente')
    } finally {
      setSaving(false)
    }
  }

  async function saveAllBalances() {
    if (!client || !isAdmin) return
    setSaving(true)
    setError('')
    try {
      const rows = employees
        .filter((employee) => employee.active !== false)
        .map((employee) => {
          const draft = balanceDrafts[employee.id] || EMPTY_BALANCE
          return {
            employee_id: employee.id,
            year,
            vacation_previous_balance: parseNumber(draft.vacation_previous_balance),
            vacation_annual_projection: parseNumber(draft.vacation_annual_projection),
            permission_previous_balance: parseNumber(draft.permission_previous_balance),
            permission_annual_projection: parseNumber(draft.permission_annual_projection),
            notes: String(draft.notes || '').trim() || null,
          }
        })

      const { error: balanceError } = await client
        .from('employee_year_balances')
        .upsert(rows, { onConflict: 'employee_id,year' })
      if (balanceError) throw balanceError

      const newMap = {}
      for (const row of rows) newMap[row.employee_id] = row
      setBalanceRowsByEmployee(newMap)
      setStatus('Saldi annuali salvati')
    } catch (err) {
      setError(err.message || 'Errore nel salvataggio dei saldi')
    } finally {
      setSaving(false)
    }
  }

  async function copyPreviousYearInEmptyFields() {
    if (!client || !isAdmin) return
    setSaving(true)
    setError('')
    try {
      const { data, error: previousError } = await client
        .from('employee_year_balances')
        .select('*')
        .eq('year', year - 1)
      if (previousError) throw previousError

      const previousMap = {}
      for (const row of data || []) previousMap[row.employee_id] = row

      setBalanceDrafts((current) => {
        const next = { ...current }
        for (const employee of employees) {
          const prev = previousMap[employee.id]
          if (!prev) continue
          const draft = next[employee.id] || EMPTY_BALANCE
          next[employee.id] = {
            vacation_previous_balance:
              draft.vacation_previous_balance === '' ? prev.vacation_previous_balance ?? '' : draft.vacation_previous_balance,
            vacation_annual_projection:
              draft.vacation_annual_projection === '' ? prev.vacation_annual_projection ?? '' : draft.vacation_annual_projection,
            permission_previous_balance:
              draft.permission_previous_balance === '' ? prev.permission_previous_balance ?? '' : draft.permission_previous_balance,
            permission_annual_projection:
              draft.permission_annual_projection === '' ? prev.permission_annual_projection ?? '' : draft.permission_annual_projection,
            notes: draft.notes || prev.notes || '',
          }
        }
        return next
      })
      setStatus('Saldi anno precedente copiati nei campi vuoti')
    } catch (err) {
      setError(err.message || 'Errore nella copia dei saldi')
    } finally {
      setSaving(false)
    }
  }

  function openNewEmployeeModal() {
    setEmployeeModal({
      id: '',
      name: '',
      department: 'SALA',
      sort_order: employees.filter((employee) => employee.department === 'SALA').length + 1,
      active: true,
      standard_rest_day: '',
    })
  }

  function openEditEmployeeModal(employee) {
    setEmployeeModal({
      id: employee.id,
      name: employee.name,
      department: employee.department,
      sort_order: employee.sort_order ?? 0,
      active: employee.active !== false,
      standard_rest_day: employee.standard_rest_day ?? '',
    })
  }

  function openPrintView() {
    const monthLabel = `${MONTHS[monthIndex]} ${year}`
    const html = buildPrintHtml({
      monthLabel,
      grouped: allGrouped,
      monthDays,
      entries: yearEntries,
      redDatesByDate,
      includeNotes: true,
    })
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const printWindow = window.open(url, '_blank')
    if (!printWindow) {
      URL.revokeObjectURL(url)
      setError('Impossibile aprire la finestra di stampa. Verifica che il browser non la stia bloccando.')
      return
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }

  function prevMonth() {
    if (monthIndex === 0) {
      setMonthIndex(11)
      setYear((y) => y - 1)
    } else {
      setMonthIndex((m) => m - 1)
    }
  }

  function nextMonth() {
    if (monthIndex === 11) {
      setMonthIndex(0)
      setYear((y) => y + 1)
    } else {
      setMonthIndex((m) => m + 1)
    }
  }

  const calendarVisible = !isAdmin || activeAdminView === 'calendar'
  const todayKey = fmtDateKey(now)
  const calendarRef = useRef(null)
  const lastWeek = useRef(null)
  const [jump, setJump] = useState(0)
  const [legendOpen, setLegendOpen] = useState(false)
  const hasRows = filteredEmployees.length > 0
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 700px)').matches)
  const [personal, setPersonal] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const individual = phone && personal && hasRows
  const person = filteredEmployees.find(row => String(row.id) === selectedId) || filteredEmployees[0]

  useEffect(() => {
    const media = window.matchMedia('(max-width: 700px)')
    const update = () => setPhone(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  function showPersonalMonth(id) {
    const box = calendarRef.current
    if (box) lastWeek.current = { year, month: monthIndex, jump, left: box.scrollLeft, top: box.scrollTop }
    if (id != null) setSelectedId(String(id))
    setPersonal(true)
  }

  function moveWeek(direction) {
    const box = calendarRef.current
    if (!box) return
    const width = box.querySelector('thead th:nth-child(2)').getBoundingClientRect().width
    box.scrollLeft += direction * 7 * width
  }

  const days = monthDays.map(date => {
    const key = fmtDateKey(date)
    const red = isRedDate(key)
    const today = key === todayKey
    const classes = [red && 'blocked', today && 'today', date.getDay() === 1 && 'monday'].filter(Boolean).join(' ')
    return { date, key, red, today, classes, dateLabel: formatItalianDateKey(key) }
  })

  useEffect(() => {
    const box = calendarRef.current
    if (!box) return
    const previous = lastWeek.current
    if (phone && previous && previous.month === monthIndex && previous.year === year && previous.jump === jump) {
      box.scrollLeft = previous.left
      box.scrollTop = previous.top
      lastWeek.current = null
      return
    }
    lastWeek.current = null
    const target = box.querySelector('thead .today')
    const frozen = box.querySelector('thead th').offsetWidth
    box.scrollLeft = target ? target.offsetLeft - frozen - (box.clientWidth - frozen - target.offsetWidth) / 2 : 0
  }, [calendarVisible, monthIndex, year, jump, compactView, hasRows, todayKey, phone, individual])

  const filters = (
    <div className="filters">
      <div className="departments" role="group" aria-label="Filtra per reparto">
        {['TUTTI', ...DEPARTMENTS].map(dep => (
          <button key={dep} aria-pressed={departmentFilter === dep}
            onClick={() => setDepartmentFilter(dep)}>{titleCase(dep)}</button>
        ))}
      </div>
      <label className="find"><Icon name="search" />
        <input type="search" aria-label="Cerca dipendente" placeholder="Cerca dipendente" value={search}
          onChange={e => setSearch(e.target.value)} />
      </label>
    </div>
  )

  return (
    <div className={`ferie-shell ${compactView ? 'compact' : ''}`}>
      <style>{APP_CSS}</style>
      <header className="mast">
        {logoVisible ? <img src={LOGO_SRC} alt="Amici Miei" onError={() => setLogoVisible(false)} /> : null}
        <h1>Piano ferie{!logoVisible && ' · Amici Miei'}</h1>
        <div className="tools no-print">
          <span role="status" className="sync">{loading ? 'Caricamento…' : saving ? 'Salvataggio…' :
            isAdmin && !error ? status : ''}</span>
          <button className="tool" aria-label="Ricarica pagina" title="Ricarica pagina" disabled={saving}
            onClick={() => window.location.reload()}><Icon name="refresh" /></button>
          {isAdmin ? (
            <button className="tool" onClick={handleLogout} disabled={saving}><Icon name="exit" />Esci admin</button>
          ) : (
            <button className="tool" aria-expanded={showAdminBox} onClick={() => setShowAdminBox(v => !v)}>
              <Icon name="lock" />Admin
            </button>
          )}
        </div>
      </header>
      {showAdminBox && !isAdmin ? (
        <form onSubmit={handleLogin} className="admin-box ferie-card no-print">
          <div className="control">
            <label htmlFor="email">Email amministratore</label>
            <input id="email" className="input" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="control">
            <label htmlFor="password">Password</label>
            <input id="password" className="input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <button className="button green" type="submit" disabled={saving}>Entra</button>
        </form>
      ) : null}
      {isAdmin && (
        <nav className="tabs no-print" aria-label="Amministrazione">
          {Object.entries({ calendar: 'Calendario', employees: 'Dipendenti', balances: 'Saldi annuali', 'red-dates': 'Date rosse' })
            .map(([key, label]) => <button key={key} aria-pressed={activeAdminView === key}
              onClick={() => setActiveAdminView(key)}>{label}</button>)}
        </nav>
      )}
      {phone && !error && (loading || saving || (isAdmin && /salvat|rimossa|attivato|copiati/i.test(status))) &&
        <div className="mobile-status" role="status">{loading ? 'Caricamento…' : saving ? 'Salvataggio…' : status}</div>}
      {error && <div role="alert" className="notice error">{error}</div>}
      {calendarVisible && (
        <>
          <div className="period">
            <div className="date-nav">
              <div className="month-title">
                <label>{MONTHS[monthIndex]}<Icon name="down" />
                  <select aria-label="Mese" value={monthIndex} onChange={e => setMonthIndex(Number(e.target.value))}>
                    {MONTHS.map((name, i) => <option key={name} value={i}>{name}</option>)}
                  </select>
                </label>
                <input aria-label="Anno" inputMode="numeric" type="number" key={year} defaultValue={year} min="1000" max="9999"
                  onKeyDown={e => { if (e.key === 'Enter') e.target.blur() }}
                  onBlur={e => {
                    const value = e.target.valueAsNumber
                    if (Number.isInteger(value) && value >= 1000 && value <= 9999) setYear(value)
                    else e.target.value = year
                  }} />
              </div>
              <div className="arrows no-print">
                <button className="tool" aria-label="Mese precedente" onClick={prevMonth}><Icon name="left" /></button>
                <button className="tool" onClick={() => {
                  const date = new Date()
                  setYear(date.getFullYear())
                  setMonthIndex(date.getMonth())
                  setJump(v => v + 1)
                }}>Oggi</button>
                <button className="tool" aria-label="Mese successivo" onClick={nextMonth}><Icon name="right" /></button>
              </div>
            </div>
            <div className="tools actions no-print">
              {phone ? (
                <div className="density" role="group" aria-label="Vista">
                  <button aria-pressed={!individual} onClick={() => setPersonal(false)}><Icon name="grid" />7 giorni</button>
                  <button aria-pressed={individual} disabled={!hasRows} onClick={() => showPersonalMonth()}><Icon name="detail" />Mese</button>
                </div>
              ) : (
                <div className="density" role="group" aria-label="Vista">
                  <button aria-pressed={compactView} onClick={() => setCompactView(true)}><Icon name="grid" />Compatta</button>
                  <button aria-pressed={!compactView} onClick={() => setCompactView(false)}><Icon name="detail" />Dettagliata</button>
                </div>
              )}
              {phone && <button className="tool" aria-expanded={legendOpen} onClick={() => setLegendOpen(v => !v)}><Icon name="info" />Legenda</button>}
              <button aria-label="Stampa mese" className="tool print" title="Stampa tutti i reparti" onClick={openPrintView}><Icon name="print" />{!phone && "Stampa mese"}</button>
            </div>
          </div>
          <section className="ferie-card planner">
            <div className="bar no-print">
              {individual ? (
                <select className="person" aria-label="Dipendente" value={String(person.id)} onChange={e => setSelectedId(e.target.value)}>
                  {DEPARTMENTS.map(dep => grouped[dep].length > 0 && (
                    <optgroup label={titleCase(dep)} key={dep}>
                      {grouped[dep].map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
                    </optgroup>
                  ))}
                </select>
              ) : filters}
              {individual && (search || departmentFilter !== 'TUTTI') &&
                <button className="tool" onClick={() => { setSelectedId(String(person.id)); setSearch(''); setDepartmentFilter('TUTTI') }}>Tutti</button>}
            </div>
            <div className={'key' + (legendOpen ? ' expanded' : '')}>
              {Object.entries(CODE_LABELS).filter(([code]) => code).map(([code, label]) =>
                <span key={code}><b className={getCodeClass(code)}>{code}</b>{label}</span>)}
              <span><b className="rest" />Riposo standard</span>
              <span><b className="blocked" />Data rossa · ferie e permessi non richiedibili</span>
              <span><i className="dot" />Nota</span>
            </div>
            {individual ? (
              <div className="personal">
                {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(name => <small key={name}>{name}</small>)}
                {days.map(({ date, key, classes, red, dateLabel }, i) => {
                  const entry = getEntry(person.id, key)
                  const rest = isEmployeeRestDay(person, date)
                  return (
                    <button key={key} className={classes + (rest ? ' rest' : '')} disabled={isAdmin && saving}
                      style={i === 0 ? { gridColumnStart: (date.getDay() + 6) % 7 + 1 } : undefined}
                      aria-label={dayLabel(person, dateLabel, entry, rest, red)}
                      onClick={() => isAdmin ? openEditor(person, date) : openViewer(person, date)}>
                      <span>{date.getDate()}</span>
                      <b className={getCodeClass(entry.code)}>{normalizeCode(entry.code)}</b>
                      {entry.note && <i className="dot" />}
                    </button>
                  )
                })}
              </div>
            ) : hasRows ? (
              <div className="scroll" ref={calendarRef} role="region" aria-label="Calendario mensile" tabIndex={0}>
                <table className="plan" aria-label={MONTHS[monthIndex] + ' ' + year}>
                  <thead>
                    <tr>
                      <th className="frozen" scope="col">
                        {phone ? <div className="week-nav">
                          <button aria-label="Indietro di 7 giorni" onClick={() => moveWeek(-1)}><Icon name="left" /></button>
                          <button aria-label="Avanti di 7 giorni" onClick={() => moveWeek(1)}><Icon name="right" /></button>
                        </div> : 'Dipendente'}
                      </th>
                      {days.map(({ date, key, classes, today, red }) => (
                        <th key={key} scope="col" className={classes} aria-current={today ? 'date' : undefined}
                          title={red ? getRedDateInfo(key)?.label || 'Data rossa' : undefined}>
                          <small>{WEEKDAYS[date.getDay()]}</small>
                          <span>{date.getDate()}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  {DEPARTMENTS.map(dep => {
                    const rows = grouped[dep]
                    if (!rows.length) return null
                    return (
                      <tbody key={dep}>
                        <tr className="group">
                          <th scope="rowgroup" colSpan={days.length + 1}>
                            <div><Icon name={dep} />{titleCase(dep)} <span>{rows.length}</span></div>
                          </th>
                        </tr>
                        {rows.map(employee => (
                          <tr key={employee.id}>
                            <th className="frozen" scope="row" title={employee.name}>
                              {phone ? <button className="pick-name" aria-label={'Mese di ' + employee.name}
                                onClick={() => showPersonalMonth(employee.id)}>{employee.name}</button> : employee.name}
                            </th>
                            {days.map(({ date, key, classes, red, dateLabel }, i) => {
                              const entry = getEntry(employee.id, key)
                              const rest = isEmployeeRestDay(employee, date)
                              const code = normalizeCode(entry.code)
                              const linked = delta => code === 'F' && days[i + delta] &&
                                normalizeCode(getEntry(employee.id, days[i + delta].key).code) === 'F'
                              const label = dayLabel(employee, dateLabel, entry, rest, red)
                              return (
                                <td key={key} className={classes + (rest ? ' rest' : '')}>
                                  <button className={['day', getCodeClass(code), linked(-1) && 'join-left', linked(1) && 'join-right'].filter(Boolean).join(' ')}
                                    title={entry.note ? label + ' · ' + entry.note : label} aria-label={label}
                                    disabled={isAdmin && saving}
                                    onClick={() => isAdmin ? openEditor(employee, date) : openViewer(employee, date)}>
                                    {code}
                                    {entry.note && <i className="dot" />}
                                  </button>
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    )
                  })}
                </table>
              </div>
            ) : !error && (
              <div className="empty-state">{loading ? 'Caricamento…' : employees.length ? 'Nessun dipendente trovato.' : 'Nessun dipendente disponibile.'}
                {(search || departmentFilter !== 'TUTTI') && <button className="tool" onClick={() => { setSearch(''); setDepartmentFilter('TUTTI') }}>Azzera filtri</button>}
              </div>
            )}
          </section>
        </>
      )}
      {isAdmin && activeAdminView === 'balances' && <div className="bar no-print">{filters}</div>}

      {isAdmin && activeAdminView === 'employees' ? (
        <>
          <section className="ferie-card legend-card no-print">
            <div className="list-actions">
              <div className="legend-row">
                <span className="legend-chip">Gestione staff</span>
                <span className="legend-chip">Riposi individuali storici: 11/05/2026–15/09/2026</span>

              </div>
              <button className="button green" style={{ width: 'auto' }} onClick={openNewEmployeeModal}>
                Nuovo dipendente
              </button>
            </div>
          </section>


          <section className="ferie-card section-card">
            <div className="section-head">
              <div>
                <h2>Gestione dipendenti</h2>
                <div className="section-meta">Aggiungi, modifica, ordina o disattiva i dipendenti</div>
              </div>
            </div>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Reparto</th>
                    <th>Ordine</th>
                    <th>Riposo 11/05–15/09</th>
                    <th>Stato</th>
                    <th style={{ width: 240 }}>Azioni</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((employee) => (
                    <tr key={employee.id}>
                      <td title={employee.name} style={{ whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', maxWidth: 320 }}>
                        {employee.name}
                      </td>
                      <td>{employee.department}</td>
                      <td>{employee.sort_order ?? 0}</td>
                      <td>{getRestDayLabel(employee.standard_rest_day)}</td>
                      <td>{employee.active !== false ? 'Attivo' : 'Non attivo'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button className="button secondary" style={{ width: 'auto' }} onClick={() => openEditEmployeeModal(employee)}>
                            Modifica
                          </button>
                          <button className="button ghost" style={{ width: 'auto' }} onClick={() => toggleEmployeeActive(employee)} disabled={saving}>
                            {employee.active !== false ? 'Disattiva' : 'Riattiva'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!employees.length ? (
                    <tr>
                      <td colSpan={6} className="empty-state">Nessun dipendente presente.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}

      {isAdmin && activeAdminView === 'red-dates' ? (
        <>
          <section className="ferie-card legend-card no-print">
            <div className="legend-top">
              <div className="legend-row">
                <span className="legend-chip red-date-legend"><strong>Data Rossa</strong> ferie/permessi non richiedibili</span>
                <span className="legend-chip">L&apos;admin può comunque inserire manualmente F o P</span>
              </div>
            </div>
          </section>


          <section className="ferie-card section-card">
            <div className="section-head">
              <div>
                <h2>Date rosse</h2>
                <div className="section-meta">Imposta singole date o intervalli da evidenziare nel calendario</div>
              </div>
            </div>
            <div style={{ padding: 16 }}>
              <div className="red-date-form">
                <div className="control">
                  <label>Data da</label>
                  <input
                    className="input"
                    type="date"
                    value={redDateDraft.start_date}
                    onChange={(e) => setRedDateDraft({ ...redDateDraft, start_date: e.target.value, end_date: redDateDraft.end_date || e.target.value })}
                  />
                </div>
                <div className="control">
                  <label>Data a (opzionale)</label>
                  <input
                    className="input"
                    type="date"
                    min={redDateDraft.start_date || undefined}
                    value={redDateDraft.end_date}
                    onChange={(e) => setRedDateDraft({ ...redDateDraft, end_date: e.target.value })}
                  />
                </div>
                <div className="control">
                  <label>Motivo / nota</label>
                  <input
                    className="input"
                    value={redDateDraft.label}
                    onChange={(e) => setRedDateDraft({ ...redDateDraft, label: e.target.value })}
                    placeholder="Es. festività, evento, alta stagione"
                  />
                </div>
                <div className="control">
                  <label>&nbsp;</label>
                  <button className="button danger" onClick={saveRedDateRange} disabled={saving || !redDateDraft.start_date}>
                    {saving ? 'Salvataggio...' : 'Aggiungi Data Rossa'}
                  </button>
                </div>
              </div>
              <div className="field-note" style={{ marginTop: 10 }}>
                Se inserisci una data finale, tutte le date comprese nell&apos;intervallo diventano rosse. È solo un&apos;indicazione visiva: l&apos;amministratore può comunque inserire ferie o permessi.
              </div>
            </div>

            <div className="red-date-list">
              {redDates.length ? redDates.map((row) => (
                <div className="red-date-row" key={row.id || row.red_date}>
                  <div><span className="red-date-badge">{formatItalianDateKey(row.red_date)}</span></div>
                  <div>
                    <strong>{row.label || 'Ferie/permessi non richiedibili'}</strong>
                    <div className="field-note">Visibile a tutti nella tabella mensile e nella stampa mese.</div>
                  </div>
                  <button className="button ghost" style={{ width: 'auto' }} onClick={() => removeRedDate(row)} disabled={saving}>
                    Rimuovi
                  </button>
                </div>
              )) : (
                <div className="empty-state">Nessuna Data Rossa impostata per il {year}.</div>
              )}
            </div>
          </section>
        </>
      ) : null}

      {isAdmin && activeAdminView === 'balances' ? (
        <>
          <section className="ferie-card legend-card no-print">
            <div className="list-actions">
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <label className="switch-pill">
                  <input
                    type="checkbox"
                    checked={showOnlyAnomalies}
                    onChange={(e) => setShowOnlyAnomalies(e.target.checked)}
                  />
                  Solo anomalie
                </label>
                <span className="legend-chip">Saldi in giorni</span>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="button secondary" style={{ width: 'auto' }} onClick={copyPreviousYearInEmptyFields} disabled={saving}>
                  Copia da anno precedente
                </button>
                <button className="button green" style={{ width: 'auto' }} onClick={saveAllBalances} disabled={saving}>
                  Salva saldi annuali
                </button>
              </div>
            </div>
          </section>


          <section className="ferie-card section-card">
            <div className="section-head">
              <div>
                <h2>Saldi annuali {year}</h2>
                <div className="section-meta">Manuali + calcoli automatici da calendario</div>
              </div>
            </div>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Dipendente</th>
                    <th>Reparto</th>
                    <th>Saldo ferie prec.</th>
                    <th>Proiezione ferie</th>
                    <th>Ferie mese</th>
                    <th>Ferie anno</th>
                    <th>Ferie residue</th>
                    <th>Saldo permessi prec.</th>
                    <th>Proiezione permessi</th>
                    <th>Permessi mese</th>
                    <th>Permessi anno</th>
                    <th>Permessi residui</th>
                  </tr>
                </thead>
                <tbody>
                  {balancesTableRows.map((row) => (
                    <tr key={row.employee.id} style={row.anomaly ? { background: '#fff8eb' } : undefined}>
                      <td title={row.employee.name} style={{ whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', maxWidth: 240 }}>
                        {row.employee.name}
                      </td>
                      <td>{row.employee.department}</td>
                      <td>
                        <input
                          className="admin-input"
                          type="number"
                          value={row.draft.vacation_previous_balance}
                          onChange={(e) => setBalanceDrafts((current) => ({
                            ...current,
                            [row.employee.id]: { ...row.draft, vacation_previous_balance: e.target.value },
                          }))}
                        />
                      </td>
                      <td>
                        <input
                          className="admin-input"
                          type="number"
                          value={row.draft.vacation_annual_projection}
                          onChange={(e) => setBalanceDrafts((current) => ({
                            ...current,
                            [row.employee.id]: { ...row.draft, vacation_annual_projection: e.target.value },
                          }))}
                        />
                      </td>
                      <td>{row.counters.vacationMonth}</td>
                      <td>{row.counters.vacationYear}</td>
                      <td style={{ fontWeight: 700, color: row.vacationRemaining < 0 ? '#b42318' : undefined }}>{row.vacationRemaining}</td>
                      <td>
                        <input
                          className="admin-input"
                          type="number"
                          value={row.draft.permission_previous_balance}
                          onChange={(e) => setBalanceDrafts((current) => ({
                            ...current,
                            [row.employee.id]: { ...row.draft, permission_previous_balance: e.target.value },
                          }))}
                        />
                      </td>
                      <td>
                        <input
                          className="admin-input"
                          type="number"
                          value={row.draft.permission_annual_projection}
                          onChange={(e) => setBalanceDrafts((current) => ({
                            ...current,
                            [row.employee.id]: { ...row.draft, permission_annual_projection: e.target.value },
                          }))}
                        />
                      </td>
                      <td>{row.counters.permissionMonth}</td>
                      <td>{row.counters.permissionYear}</td>
                      <td style={{ fontWeight: 700, color: row.permissionRemaining < 0 ? '#b42318' : undefined }}>{row.permissionRemaining}</td>
                    </tr>
                  ))}
                  {!balancesTableRows.length ? (
                    <tr>
                      <td colSpan={12} className="empty-state">Nessun dato disponibile per i filtri attivi.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}

      {editorState ? (
        <div className="editor-overlay" onClick={() => !saving && setEditorState(null)}>
          <div className="editor-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="editor-title">Modifica giornata</h3>
            <div className="editor-meta">
              <strong>{editorState.employeeName}</strong><br />
              {editorState.dateLabel}
            </div>

            {editorState.isRedDate ? (
              <div className="notice error" style={{ marginBottom: 14 }}>
                <strong>Data Rossa:</strong> {editorState.redDateLabel || 'ferie e permessi normalmente non richiedibili'}. Come amministratore puoi comunque inserire manualmente una causale.
              </div>
            ) : null}

            <div className="control">
              <label>Causale</label>
              <select
                className="select"
                value={editorState.code}
                onChange={(e) => setEditorState({ ...editorState, code: e.target.value })}
              >
                {CODE_OPTIONS.map((code) => (
                  <option key={code || 'EMPTY'} value={code}>{code ? `${code} · ${getCodeLabel(code)}` : 'Vuoto'}</option>
                ))}
              </select>

              <div className="field-note">Causale selezionata: <strong>{getCodeLabel(editorState.code)}</strong></div>

              <div className="quick-code-grid">
                {CODE_OPTIONS.map((code) => (
                  <button
                    key={code || 'VUOTO'}
                    className={`quick-code-btn ${getCodeClass(code)} ${editorState.code === code ? 'active' : ''}`}
                    onClick={() => setEditorState({ ...editorState, code })}
                    type="button"
                  >
                    {code || '·'}
                  </button>
                ))}
              </div>
            </div>

            <div className="control" style={{ marginTop: 12 }}>
              <label>Note</label>
              <textarea
                className="textarea"
                value={editorState.note}
                onChange={(e) => setEditorState({ ...editorState, note: e.target.value })}
                placeholder="Aggiungi una nota per questa giornata"
              />
            </div>

            <div className="range-row">
              <div className="control">
                <label>Applica da</label>
                <input className="input" value={editorState.dateKey} disabled />
              </div>
              <div className="control">
                <label>Applica fino a</label>
                <select
                  className="select"
                  value={editorState.applyUntil}
                  onChange={(e) => setEditorState({ ...editorState, applyUntil: e.target.value })}
                >
                  {monthDays
                    .map((date) => fmtDateKey(date))
                    .filter((dateKey) => dateKey >= editorState.dateKey)
                    .map((dateKey) => <option key={dateKey} value={dateKey}>{dateKey}</option>)}
                </select>
              </div>
            </div>

            <div className="field-note">
              Se applichi la causale su più giorni, il sistema esclude automaticamente il giorno non lavorativo previsto per ciascuna data: lunedì fino al 10/05, riposo individuale dall’11/05 al 15/09 e mercoledì dal 16/09/2026.
            </div>

            <div className="summary-grid">
              {(() => {
                const summary = getEmployeeSummary(editorState.employeeId)
                return (
                  <>
                    <SummaryBox label="Ferie mese" value={summary.vacationMonth} />
                    <SummaryBox label="Ferie residue" value={summary.vacationRemaining} />
                    <SummaryBox label="Permessi mese" value={summary.permissionMonth} />
                    <SummaryBox label="Permessi residui" value={summary.permissionRemaining} />
                  </>
                )
              })()}
            </div>

            <div className="editor-actions">
              <button className="button secondary" style={{ width: 'auto' }} onClick={() => setEditorState(null)} disabled={saving}>Annulla</button>
              <button className="button ghost" style={{ width: 'auto' }} onClick={clearEditor} disabled={saving}>Svuota</button>
              <button className="button green" style={{ width: 'auto' }} onClick={saveEditor} disabled={saving}>
                {saving ? 'Salvataggio...' : 'Salva'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {viewState ? (
        <div className="editor-overlay" onClick={() => setViewState(null)}>
          <div className="editor-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="editor-title">Dettaglio giornata</h3>
            <div className="editor-meta">
              <strong>{viewState.employeeName}</strong><br />
              {viewState.dateLabel}
            </div>

            {viewState.isRedDate ? (
              <div className="notice error" style={{ marginBottom: 12 }}>
                <strong>Data Rossa:</strong> {viewState.redDateLabel || 'in questa data non è possibile richiedere ferie o permessi.'}
              </div>
            ) : null}

            <div className="notice" style={{ marginBottom: 12 }}>
              <strong>Causale:</strong> {getCodeLabel(viewState.code)}
              {viewState.isStandardRestDay ? <><br /><strong>Nota operativa:</strong> {viewState.standardRestDayDescription || `giorno non lavorativo standard (${viewState.standardRestDayLabel})`}.</> : null}
            </div>

            <div className="control">
              <label>Note</label>
              <div className="notice" style={{ marginBottom: 0 }}>
                {viewState.note || 'Nessuna nota per questa giornata.'}
              </div>
            </div>

            <div className="editor-actions">
              <button className="button green" style={{ width: 'auto' }} onClick={() => setViewState(null)}>
                Chiudi
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {employeeModal ? (
        <div className="editor-overlay" onClick={() => !saving && setEmployeeModal(null)}>
          <div className="editor-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="editor-title">{employeeModal.id ? 'Modifica dipendente' : 'Nuovo dipendente'}</h3>
            <div className="range-row">
              <div className="control">
                <label>Nome</label>
                <input
                  className="input"
                  value={employeeModal.name}
                  onChange={(e) => setEmployeeModal({ ...employeeModal, name: e.target.value })}
                />
              </div>
              <div className="control">
                <label>Reparto</label>
                <select
                  className="select"
                  value={employeeModal.department}
                  onChange={(e) => setEmployeeModal({ ...employeeModal, department: e.target.value })}
                >
                  {DEPARTMENTS.map((dep) => <option key={dep} value={dep}>{dep}</option>)}
                </select>
              </div>
            </div>

            <div className="range-row">
              <div className="control">
                <label>Ordine visualizzazione</label>
                <input
                  className="input"
                  type="number"
                  value={employeeModal.sort_order}
                  onChange={(e) => setEmployeeModal({ ...employeeModal, sort_order: e.target.value })}
                />
              </div>
              <div className="control">
                <label>Riposo storico 11/05–15/09/2026</label>
                <select
                  className="select"
                  value={String(employeeModal.standard_rest_day ?? '')}
                  onChange={(e) => setEmployeeModal({ ...employeeModal, standard_rest_day: e.target.value })}
                >
                  {REST_DAY_OPTIONS.map((option) => <option key={option.label} value={option.value}>{option.label}</option>)}
                </select>
              </div>
            </div>

            <div className="range-row">
              <div className="control">
                <label>Stato</label>
                <select
                  className="select"
                  value={employeeModal.active ? 'true' : 'false'}
                  onChange={(e) => setEmployeeModal({ ...employeeModal, active: e.target.value === 'true' })}
                >
                  <option value="true">Attivo</option>
                  <option value="false">Non attivo</option>
                </select>
              </div>
              <div className="control">
                <label>&nbsp;</label>
                <div className="field-note">
                  Questo valore resta necessario per i calcoli storici dall’11/05/2026 al 15/09/2026. Dal 16/09/2026 la chiusura standard è mercoledì per tutti e questo campo non modifica i periodi successivi.
                </div>
              </div>
            </div>

            <div className="editor-actions">
              <button className="button secondary" style={{ width: 'auto' }} onClick={() => setEmployeeModal(null)} disabled={saving}>Annulla</button>
              <button className="button green" style={{ width: 'auto' }} onClick={saveEmployee} disabled={saving}>Salva</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function SummaryBox({ label, value }) {
  return (
    <div className="summary-box">
      <div className="summary-label">{label}</div>
      <div className="summary-value">{value}</div>
    </div>
  )
}
