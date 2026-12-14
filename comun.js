/* Permisos AHC — lo que comparten las dos páginas */
var SERVICIO = 'https://script.google.com/macros/s/AKfycbwW5zPL9VIlcJ9s_JzJIK_OTBL55OdQexDRn5w2XMzq1SJmhnu9AJ-UqlOP5Rn-GVgiyQ/exec'; // dirección del Apps Script; la pone construir_web.py
function $(id) { return document.getElementById(id); }

/** Manda una petición al servicio. Rechaza con un mensaje que se puede enseñar. */
function pedir(datos) {
  // text/plain evita la consulta previa de permisos del navegador, que Apps Script no contesta.
  return fetch(SERVICIO, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) })
    .then(function (r) { return r.json(); })
    .catch(function () { throw { mensaje: 'No hay conexión con el sistema. Revisa tu internet e inténtalo otra vez.' }; })
    .then(function (r) { if (!r.ok) throw r; return r; });
}

/** Crea un elemento. Los textos van como texto, nunca como HTML: vienen de personas. */
function el(etiqueta, clase, texto) {
  var e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

/** Deshabilita el botón mientras trabaja y le cambia el rótulo. */
function ocupar(boton, texto) {
  var antes = boton.textContent;
  boton.disabled = true;
  boton.textContent = texto;
  return function () { boton.disabled = false; boton.textContent = antes; };
}

var DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function fecha(iso) {
  var d = new Date(iso + 'T12:00:00Z');
  return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MESES[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}
function hora(h) {
  var n = Number(h.slice(0, 2));
  return ((n + 11) % 12 + 1) + ':' + h.slice(3) + (n < 12 ? ' a. m.' : ' p. m.');
}
function rango(s) {
  if (s.horas) return fecha(s.desde) + ', ' + hora(s.horaDesde) + ' a ' + hora(s.horaHasta);
  return s.desde === s.hasta ? fecha(s.desde) : fecha(s.desde) + ' al ' + fecha(s.hasta);
}
function num(n) { return String(Math.round(n * 100) / 100); }
function dias(n) { return num(n) + (n === 1 ? ' día' : ' días'); }
function duracion(s) { return s.horas ? num(s.horas) + (s.horas === 1 ? ' hora' : ' horas') : num(s.total) + (s.total === 1 ? ' día hábil' : ' días hábiles'); }

/** Lee un archivo para enviarlo. Las fotos se reducen: una del celular pesa 5 MB o más. */
function leerArchivo(f) {
  function tal() {
    return new Promise(function (bien, mal) {
      if (f.size > 8 * 1024 * 1024) return mal({ mensaje: 'El archivo pesa más de 8 MB. Usa uno más liviano o una foto.' });
      var r = new FileReader();
      r.onload = function () { bien({ datos: r.result }); };
      r.onerror = function () { mal({ mensaje: 'No se pudo leer el archivo.' }); };
      r.readAsDataURL(f);
    });
  }
  if (!/^image\//.test(f.type)) return tal();
  return new Promise(function (bien, mal) {
    var img = new Image(), url = URL.createObjectURL(f);
    img.onload = function () {
      var e = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
      var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      bien({ datos: c.toDataURL('image/jpeg', 0.85) });
    };
    img.onerror = function () { URL.revokeObjectURL(url); tal().then(bien, mal); };
    img.src = url;
  });
}
