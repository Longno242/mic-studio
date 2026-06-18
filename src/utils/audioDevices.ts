/** Returns true if this output device can act as a virtual mic input for other apps */
export function isVirtualCableDevice(label: string): boolean {
  const l = label.toLowerCase();
  return (
    l.includes('cable input') ||
    l.includes('vb-audio') ||
    l.includes('voicemeeter') ||
    l.includes('virtual cable') ||
    l.includes('blackhole') ||
    l.includes('vac ') ||
    l.includes('line (virtual')
  );
}

/** Suggested mic input name in other apps (companion to cable output) */
export function getVirtualMicInputHint(outputLabel: string): string {
  const l = outputLabel.toLowerCase();
  if (l.includes('cable input')) return 'CABLE Output (VB-Audio Virtual Cable)';
  if (l.includes('voicemeeter')) return 'VoiceMeeter Output (or VAIO)';
  return 'The matching virtual mic / input device for your cable';
}

export const VB_CABLE_DOWNLOAD_URL = 'https://vb-audio.com/Cable/';
