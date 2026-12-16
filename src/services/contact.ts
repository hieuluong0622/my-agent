export interface ContactSettings {
  name: string;
  phone: string;
  email: string;
}

const CONTACT_KEY = 'my-agent-contact-v1';

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  name: '',
  phone: '',
  email: '',
};

export function loadContactSettings(): ContactSettings {
  try {
    const raw = localStorage.getItem(CONTACT_KEY);
    if (!raw) return DEFAULT_CONTACT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ContactSettings>;
    return {
      name: parsed.name || '',
      phone: parsed.phone || '',
      email: parsed.email || '',
    };
  } catch {
    return DEFAULT_CONTACT_SETTINGS;
  }
}

export function saveContactSettings(settings: ContactSettings): void {
  try {
    localStorage.setItem(CONTACT_KEY, JSON.stringify(settings));
  } catch {
  }
}
