'use client';
import { MapPin } from 'lucide-react';
import { useId, useState } from 'react';
import { normalizeCity, suggestCities } from '@/lib/cities';

// City field with suggestions. Whatever the rider types is tidied to one spelling
// ("thane" → "Thane", "bombay" → "Mumbai") when they leave the field.
// Controlled with value/onChange, or uncontrolled with name/defaultValue for plain forms.
export default function CityInput({ label = 'City', name, value, defaultValue = '', onChange, className, placeholder, required = true }) {
  const id = useId();
  const listId = id + '-list';
  const [own, setOwn] = useState(defaultValue);
  const text = value ?? own;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = open ? suggestCities(text).filter(city => city !== text) : [];

  function set(next) {
    if (value === undefined) setOwn(next);
    onChange?.(next);
  }

  function pick(city) {
    set(city);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(event) {
    if (!options.length) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive(i => (i + 1) % options.length); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(i => (i <= 0 ? options.length - 1 : i - 1)); }
    else if (event.key === 'Enter' && active >= 0) { event.preventDefault(); pick(options[active]); }
    else if (event.key === 'Escape') { setOpen(false); setActive(-1); }
  }

  return (
    <label className={className}>
      {label}
      <span className="city-input">
        <input
          name={name}
          value={text}
          onChange={event => { set(event.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onBlur={() => { setOpen(false); setActive(-1); const tidy = normalizeCity(text); if (tidy !== text) set(tidy); }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={options.length > 0}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          maxLength={100}
          required={required}
        />
        {options.length > 0 && (
          <ul className="city-options" id={listId} role="listbox" aria-label="Suggested cities">
            {options.map((city, i) => (
              <li
                key={city}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : undefined}
                onMouseDown={event => { event.preventDefault(); pick(city); }}
                onMouseEnter={() => setActive(i)}
              >
                <MapPin aria-hidden="true" /> {city}
              </li>
            ))}
          </ul>
        )}
      </span>
    </label>
  );
}
