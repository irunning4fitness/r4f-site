// Wix > Dev Mode > Backend > http-functions.js
// Recibe el correo de la ventana de bienvenida y lo guarda en la lista de contactos de Wix.
import { ok, badRequest } from 'wix-http-functions';
import { contacts } from 'wix-crm-backend';
import { elevate } from 'wix-auth';

const crearContacto = elevate(contacts.appendOrCreateContact);

export async function post_suscripcion(request) {
  try {
    const texto = await request.body.text();
    const datos = JSON.parse(texto || '{}');
    const correo = String(datos.correo || '').trim().toLowerCase();

    // Antispam básico: campo oculto vacío y correo con formato válido
    if (datos.web) return ok({ body: { ok: true } });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 120) {
      return badRequest({ body: { ok: false } });
    }

    await crearContacto({ emails: [{ tag: 'MAIN', email: correo }] });
    return ok({ body: { ok: true } });
  } catch (e) {
    return badRequest({ body: { ok: false } });
  }
}
