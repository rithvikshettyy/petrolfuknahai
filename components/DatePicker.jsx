'use client';
import { CalendarClock, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const pad = n => String(n).padStart(2, '0');
const toIso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = iso => {
  const [y, m, d] = (iso || '').slice(0, 10).split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};
const sameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const parseTime = iso => {
  const match = /T(\d{2}):(\d{2})/.exec(iso || '');
  return match ? { h: +match[1], m: +match[2] } : null;
};
const formatTime = ({ h, m }) => `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Themed replacement for <input type="date"> (and, with `withTime`, <input type="datetime-local">).
// Values are YYYY-MM-DD, or YYYY-MM-DDTHH:mm with `withTime`; `name` submits it through a hidden input.
// `max` is a YYYY-MM-DD string; later days are disabled. `startYearsAgo` sets where an empty picker opens.
// `yearsAhead` extends the year list past today (for scheduling future dates).
export default function DatePicker({
  name, label, defaultValue, onChange, max, minYear = 1930, startYearsAgo = 0, yearsAhead = 0,
  withTime = false, defaultTime = { h: 6, m: 0 }, placeholder = 'Select a date',
}) {
  const id = useId();
  const [value, setValueState] = useState(() => fromIso(defaultValue));
  const [time, setTimeState] = useState(() => parseTime(defaultValue) || defaultTime);
  const serialize = (d, t) => (d ? toIso(d) + (withTime ? `T${pad(t.h)}:${pad(t.m)}` : '') : '');
  const setValue = d => { setValueState(d); onChange?.(serialize(d, time)); };
  const setTime = t => { setTimeState(t); if (value) onChange?.(serialize(value, t)); };
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => new Date());
  const [focus, setFocus] = useState(null);
  const rootRef = useRef(null);
  const gridRef = useRef(null);
  const triggerRef = useRef(null);

  const maxDate = fromIso(max);
  const today = new Date();
  const maxYear = (maxDate || today).getFullYear() + yearsAhead;
  const disabled = d => (maxDate && d > maxDate) || d.getFullYear() < minYear;

  function openPicker() {
    let start = value || new Date(today.getFullYear() - startYearsAgo, today.getMonth(), startYearsAgo ? 1 : today.getDate());
    if (maxDate && start > maxDate) start = maxDate;
    setView(new Date(start.getFullYear(), start.getMonth(), 1));
    setFocus(start);
    setOpen(true);
  }

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  function pick(d) {
    if (disabled(d)) return;
    setValue(d);
    if (!withTime) close();
  }

  function moveFocus(d) {
    setFocus(d);
    if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) setView(new Date(d.getFullYear(), d.getMonth(), 1));
  }

  function onGridKey(event) {
    if (!focus) return;
    const keys = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (keys[event.key]) { event.preventDefault(); moveFocus(addDays(focus, keys[event.key])); }
    else if (event.key === 'PageUp') { event.preventDefault(); moveFocus(new Date(focus.getFullYear(), focus.getMonth() - 1, Math.min(focus.getDate(), 28))); }
    else if (event.key === 'PageDown') { event.preventDefault(); moveFocus(new Date(focus.getFullYear(), focus.getMonth() + 1, Math.min(focus.getDate(), 28))); }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(focus); }
  }

  useEffect(() => {
    if (!open) return;
    const onDown = e => { if (!rootRef.current?.contains(e.target)) close(false); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  useEffect(() => {
    if (open && focus) gridRef.current?.querySelector(`[data-day="${toIso(focus)}"]`)?.focus();
  }, [open, focus, view]);

  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i - lead));
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i);
  const prevMonth = new Date(view.getFullYear(), view.getMonth() - 1, 1);
  const nextMonth = new Date(view.getFullYear(), view.getMonth() + 1, 1);
  const canPrev = prevMonth.getFullYear() >= minYear;
  const canNext = !maxDate || nextMonth <= maxDate;
  const setViewMonth = (y, m) => { const d = new Date(y, m, 1); setView(d); setFocus(d); };

  return (
    <div className="datepicker" ref={rootRef}>
      <span className="datepicker-label" id={id + '-label'}>{label}</span>
      {name && <input type="hidden" name={name} value={serialize(value, time)} />}
      <button
        type="button"
        ref={triggerRef}
        className={'datepicker-trigger' + (value ? '' : ' empty')}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={id + '-label ' + id + '-value'}
        onClick={() => (open ? close() : openPicker())}
      >
        <span id={id + '-value'}>
          {value
            ? (withTime ? `${DAY_NAMES[value.getDay()]}, ` : '') + `${value.getDate()} ${MONTHS[value.getMonth()]} ${value.getFullYear()}` + (withTime ? ` · ${formatTime(time)}` : '')
            : placeholder}
        </span>
        {withTime ? <CalendarClock aria-hidden="true" /> : <CalendarDays aria-hidden="true" />}
      </button>

      {open && (
        <div className="datepicker-pop" role="dialog" aria-modal="false" aria-label={`Choose ${label.toLowerCase()}`}>
          <div className="datepicker-head">
            <button type="button" className="datepicker-nav" aria-label="Previous month" disabled={!canPrev} onClick={() => setViewMonth(prevMonth.getFullYear(), prevMonth.getMonth())}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <select aria-label="Month" value={view.getMonth()} onChange={e => setViewMonth(view.getFullYear(), Number(e.target.value))}>
              {MONTHS.map((m, i) => (
                <option key={m} value={i} disabled={maxDate && view.getFullYear() === maxYear && i > maxDate.getMonth()}>{m}</option>
              ))}
            </select>
            <select aria-label="Year" value={view.getFullYear()} onChange={e => {
              const y = Number(e.target.value);
              const m = maxDate && y === maxYear ? Math.min(view.getMonth(), maxDate.getMonth()) : view.getMonth();
              setViewMonth(y, m);
            }}>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <button type="button" className="datepicker-nav" aria-label="Next month" disabled={!canNext} onClick={() => setViewMonth(nextMonth.getFullYear(), nextMonth.getMonth())}>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>

          <div className="datepicker-grid" role="grid" ref={gridRef} onKeyDown={onGridKey}>
            {WEEKDAYS.map(w => <span key={w} className="datepicker-weekday" role="columnheader" aria-label={w}>{w}</span>)}
            {days.map(d => {
              const iso = toIso(d);
              const outside = d.getMonth() !== view.getMonth();
              const cls = ['datepicker-day', outside && 'outside', sameDay(d, value) && 'selected', sameDay(d, today) && 'today'].filter(Boolean).join(' ');
              return (
                <button
                  key={iso}
                  type="button"
                  role="gridcell"
                  data-day={iso}
                  className={cls}
                  disabled={disabled(d)}
                  tabIndex={sameDay(d, focus) ? 0 : -1}
                  aria-selected={sameDay(d, value) || undefined}
                  aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`}
                  onClick={() => pick(d)}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          {withTime && (
            <div className="datepicker-time" role="group" aria-label="Time">
              <span className="datepicker-time-label">Time</span>
              <select aria-label="Hour" value={time.h % 12 || 12} onChange={e => { const h12 = Number(e.target.value) % 12; setTime({ ...time, h: time.h >= 12 ? h12 + 12 : h12 }); }}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              <span aria-hidden="true">:</span>
              <select aria-label="Minutes" value={time.m} onChange={e => setTime({ ...time, m: Number(e.target.value) })}>
                {[...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), time.m])].sort((a, b) => a - b).map(m => <option key={m} value={m}>{pad(m)}</option>)}
              </select>
              <div className="datepicker-ampm">
                {['AM', 'PM'].map(p => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={(time.h < 12) === (p === 'AM')}
                    onClick={() => setTime({ ...time, h: (time.h % 12) + (p === 'PM' ? 12 : 0) })}
                  >{p}</button>
                ))}
              </div>
            </div>
          )}

          <div className="datepicker-foot">
            <button type="button" onClick={() => { setValue(null); close(); }}>Clear</button>
            <button type="button" onClick={() => close()}>Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
