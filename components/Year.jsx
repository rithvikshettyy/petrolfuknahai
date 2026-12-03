'use client';
import { useEffect, useState } from 'react';

// Shows the visitor's current year, not the build year.
export default function Year() {
  const [year, setYear] = useState(2026);
  useEffect(() => { setYear(new Date().getFullYear()); }, []);
  return <span>{year}</span>;
}
