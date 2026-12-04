'use client';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import FormMessage from './FormMessage';

export function buildCaption({ bike, ride, place }) {
  return `${ride}\n\nBike: ${bike}\nLocation: ${place}\n\nGood bikes, good people and great rides.\nRide together. Explore together. Stay safe.\n\nDM @petrol.fukna.hai to connect with the community!\n\n#PFH #PetrolFuknaHai #BikeCommunity #BikersOfIndia #BikeRide #MotorcycleLife #RideTogether #BikeMeetup #IndianBikers #MotorcycleCommunity`;
}

export default function CaptionTool() {
  const [caption, setCaption] = useState('');
  const [message, setMessage] = useState(null);

  function onSubmit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const bike = String(values.get('bike')).trim();
    const ride = String(values.get('event')).trim();
    const place = String(values.get('location')).trim();
    if (!bike || !ride || !place) { setMessage({ text: 'Fill in your bike, ride and location first.', type: 'error' }); return; }
    setCaption(buildCaption({ bike, ride, place }));
    setMessage({ text: 'Your caption is ready. Edit your details above to generate another.', type: 'success' });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(caption);
      setMessage({ text: 'Caption and hashtags copied!', type: 'success' });
    } catch {
      document.getElementById('captionOutput')?.select();
      setMessage({ text: 'Select and copy the caption above. Clipboard access is unavailable in this browser.' });
    }
  }

  return (
    <details className="caption-tool">
      <summary>Riding today? Create a caption for your post <span><Plus aria-hidden="true" /></span></summary>
      <form id="captionForm" onSubmit={onSubmit}>
        <div className="form-grid">
          <label>Your bike<input name="bike" placeholder="e.g. Royal Enfield Guerrilla 450" required maxLength={120} /></label>
          <label>Ride or event<input name="event" placeholder="e.g. Sunday breakfast ride" required maxLength={120} /></label>
          <label>Location<input name="location" placeholder="e.g. Malshej Ghat" required maxLength={120} /></label>
        </div>
        <button className="button outline" type="submit">GENERATE CAPTION</button>
        <label className="caption-output" hidden={!caption}>
          Your caption<textarea id="captionOutput" rows={7} readOnly value={caption} />
        </label>
        <button className="text-link" type="button" id="copyCaption" hidden={!caption} onClick={copy}>
          Copy caption and hashtags
        </button>
        <FormMessage id="captionMessage" message={message} />
      </form>
    </details>
  );
}
