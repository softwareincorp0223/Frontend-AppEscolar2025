import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
import QRCode from "qrcode";
import logo from "../../assets/logo_fondo.png";
import { convertirLogoABase64 } from "./Functions";

pdfMake.vfs = pdfFonts.vfs || pdfFonts;

export const exportarPDF = async (nombreArchivo, encabezados, datos, { campoQR } = {}) => {
  const logoBase64 = await convertirLogoABase64(logo);
  const hoy = new Date();
  const fecha = `${hoy.getDate()}${hoy.getMonth() + 1}${hoy.getFullYear()}`;

  // Crear tarjetas
  const tarjetas = await Promise.all(datos.map(async (item) => {
    const stack = encabezados.map((key) => ({
      text: `${key}: ${item[key.toLowerCase()] ?? ""}`,
      margin: [0, 2, 0, 2],
      fontSize: 11,
    }));

    if (campoQR) {
      stack.push(item[campoQR] ? {
        image: await QRCode.toDataURL(item[campoQR], {
          errorCorrectionLevel: "H",
          margin: 4,
          width: 440,
        }),
        fit: [110, 110],
        margin: [0, 8, 0, 4],
      } : {
        text: "QR no disponible",
        fontSize: 10,
        margin: [0, 8, 0, 4],
      });
    }

    return { stack, width: "50%", margin: [5, 5] };
  }));

  // Mantener cada fila completa para no separar los datos de su QR.
  const columnas = [];
  const columnasPorFila = 2;
  for (let i = 0; i < tarjetas.length; i += columnasPorFila) {
    columnas.push({
      unbreakable: true,
      columns: tarjetas.slice(i, i + columnasPorFila),
    });
  }

  const docDefinition = {
    pageSize: "A4",
    pageMargins: [40, 100, 40, 60],
    header: () => ({
      margin: [40, 20],
      columns: [
        logoBase64 ? { image: logoBase64, width: 80 } : {},
        { text: 'Nombre de la escuela', alignment: "right", fontSize: 14, bold: true, margin: [0, 20, 10, 0] },
      ],
    }),
    content: columnas,
  };

  pdfMake.createPdf(docDefinition).download(`${nombreArchivo}_${fecha}.pdf`);
};
