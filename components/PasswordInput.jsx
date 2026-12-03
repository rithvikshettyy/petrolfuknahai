'use client';
import { useState } from 'react';

export default function PasswordInput({ id = 'password', ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="password-wrap">
      <input id={id} name="password" type={show ? 'text' : 'password'} {...props} />
      <button
        className="show-password"
        type="button"
        aria-label="Show password"
        aria-pressed={show}
        onClick={() => setShow(value => !value)}
      >
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}
