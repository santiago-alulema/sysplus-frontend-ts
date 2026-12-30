/**
 * Imprime el HTML del reporte en un iframe oculto: el navegador abre el diálogo de impresión y con
 * "Guardar como PDF" queda el PDF vectorial, con el nombre del <title> como nombre de archivo.
 */
export function imprimirReporte(html: string): void {
  const marco = document.createElement('iframe');
  marco.setAttribute('aria-hidden', 'true');
  Object.assign(marco.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(marco);
  const doc = marco.contentDocument;
  const ventana = marco.contentWindow;
  if (!doc || !ventana) {
    marco.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  const imprimir = () => {
    ventana.focus();
    ventana.print();
    setTimeout(() => marco.remove(), 60000);
  };
  // Espera a que cargue la fuente (si hay internet) antes de imprimir.
  const fuentes = (doc as Document & { fonts?: FontFaceSet }).fonts;
  const listo = fuentes?.ready ?? Promise.resolve();
  Promise.race([listo, new Promise((r) => setTimeout(r, 2500))]).then(() => setTimeout(imprimir, 150));
}
