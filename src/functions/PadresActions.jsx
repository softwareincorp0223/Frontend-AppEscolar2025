import { showAlert } from "./general/Alerts";
import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
import QRCode from "qrcode";
import {
  InstitutoData,
  InstitutoDataAdd,
  InstitutoDataDelete,
  InstitutoDataUpdate,
} from "./general/DataActions";
import { generarCodigoQR } from "./general/Functions";
import {phpRequest} from "./general/PhpDataActions";

pdfMake.vfs = pdfFonts.vfs || pdfFonts;

export const descargarQRsPadres = async (padres) => {
  try {
    if (!padres.length) {
      showAlert("error", "No hay padres para generar QRs");
      return;
    }

    const padresConQR = await Promise.all(
      padres.map(async (padre) => {
        if (!padre.codigo_qr) {
          throw new Error(
            `No se pudo obtener el código QR de ${padre.nombre || "un padre"}`,
          );
        }

        return {
          ...padre,
          qrImagen: await QRCode.toDataURL(padre.codigo_qr, {
            errorCorrectionLevel: "H",
            margin: 4,
            width: 1040,
          }),
        };
      }),
    );

    const hoy = new Date();
    const fecha = `${hoy.getDate()}${hoy.getMonth() + 1}${hoy.getFullYear()}`;

    const content = padresConQR.map((padre, index) => ({
      stack: [
        {
          text: `${padre.nombre ?? ""} ${padre.apellido ?? ""}`.trim() || "Sin nombre",
          alignment: "center",
          bold: true,
          fontSize: 24,
          margin: [0, 40, 0, 20],
        },
        {
          text: `Correo: ${padre.correo || "Sin correo"}`,
          alignment: "center",
          fontSize: 16,
          margin: [0, 0, 0, 35],
        },
        {
          image: padre.qrImagen,
          width: 260,
          alignment: "center",
        },
      ],
      pageBreak: index < padresConQR.length - 1 ? "after" : undefined,
    }));

    const docDefinition = {
      pageSize: "A4",
      pageMargins: [40, 60, 40, 60],
      content,
    };

    pdfMake.createPdf(docDefinition).download(`QRs_Padres_${fecha}.pdf`);
  } catch (error) {
    showAlert("error", error.message || "Error al generar PDF de QRs de padres");
  }
};

export const obtenerPadres = async (setPadres) => {
  try {
    const padresApi = await InstitutoData("padre?sid_instituto=");

    setPadres(padresApi);
  } catch (error) {
    showAlert("error", "Error al obtener usuarios");
  }
};

export const handleDelete = async (row, obtenerPadres) => {
  const result = await showAlert("delete", "¿Deseas eliminar este Padre?");
  if (!result.isConfirmed) return;
  await InstitutoDataDelete(`padre/${row.id_padre}`);
  await obtenerPadres(); // refrescar tabla
  showAlert("success", "Padre eliminado correctamente");
};

export const handleDeleteVarios = async (ids, setPadres) => {
  if (ids.length == 0) {
    showAlert("error", "Selecciona los padres que deseas eliminar.");
    return;
  }
  const result = await showAlert("delete", "¿Deseas eliminar varios Padres?");
  if (!result.isConfirmed) return;
  await InstitutoDataDelete(ids, "padre", "id_padre");
  await obtenerPadres(setPadres); // refrescar tabla
  showAlert("success", "Padre eliminado correctamente");
};

export const handleSave = async (
  values,
  editing,
  setEditing,
  obtenerPadres,
) => {
  const sid_instituto = localStorage.getItem("sid_instituto");

  const generarPassword = () => Math.random().toString(36).slice(-10);

  const payload = {
    id_padre: editing ? editing.id_padre : null,
    nombre: values.nombre,
    apellido: values.apellido,
    correo: values.correo,
    contrasena: editing ? editing.contrasena : generarPassword(),
    codigo_qr: editing ? editing.codigo_qr : generarCodigoQR(),
    sid_instituto,
  };

  if (editing) {
    await InstitutoDataUpdate(`padre/${editing.id_padre}`, payload);
    showAlert("success", "Padre actualizado correctamente");
    setEditing(null);
  } else {
    const res = await InstitutoDataAdd("padre", {
      ...payload,
      creacion: new Date().toISOString(),
    });
    await phpRequest("padre.php", "modificar", {
      id_padre: res.id_padre,
    });
    showAlert("success", "Padre agregado correctamente");
  }

  await obtenerPadres();
};
