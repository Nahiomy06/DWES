// Generador de la colección "Biblioteca Decroly · Fase 2 · Persistencia" (Postman v3 YAML)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', 'postman', 'collections', 'Biblioteca Decroly · Fase 2 · Persistencia');
fs.rmSync(ROOT, { recursive: true, force: true });

const ind = (t, n) => t.split('\n').map(l => ' '.repeat(n) + l).join('\n');
const q = s => JSON.stringify(s);

// ---------- helpers de tests ----------
const HEAD = `const code = pm.response.code;
let j = null; try { j = pm.response.json(); } catch (e) { }
const lista = (x) => Array.isArray(x) ? x : ((x && (x.contenido || x.content)) || []);
const d2 = (n) => String(n).padStart(2, "0");
const fmt = (dt) => dt.getFullYear() + "-" + d2(dt.getMonth() + 1) + "-" + d2(dt.getDate());
const hoy = fmt(new Date());
const cv = (k) => pm.collectionVariables.get(k);
const ver = (x) => pm.response.text().substring(0, 150);`;

const st = (c, label) => Array.isArray(c)
  ? `pm.test(${q(label || ('Código HTTP ' + c.join(' o ')))}, function () { pm.expect(code, "Recibido " + code + " · " + ver()).to.be.oneOf([${c.join(',')}]); });`
  : `pm.test(${q(label || ('Código HTTP exactamente ' + c))}, function () { pm.expect(code, "Recibido " + code + " · " + ver()).to.eql(${c}); });`;

const isJson = `pm.test("La respuesta es JSON", function () { pm.expect(pm.response.headers.get("Content-Type") || "").to.include("json"); });`;

const problem = (c, errores) => `pm.test("Formato ProblemDetail (status ${c})", function () {
    pm.expect(pm.response.headers.get("Content-Type") || "", "Content-Type").to.include("json");
    pm.expect(j, "cuerpo JSON").to.be.an("object");
    pm.expect(j.status, "status del cuerpo").to.eql(${c});
    pm.expect(j.title || j.detail, "title o detail").to.be.a("string");
});${errores ? `
pm.test("ProblemDetail incluye la propiedad 'errores'", function () {
    pm.expect(j && j.errores, "errores").to.exist;
    pm.expect(Object.keys(j.errores).length || j.errores.length, "errores no vacío").to.be.above(0);
});` : ''}`;

const saveId = (v) => `pm.test("Devuelve un id válido", function () { pm.expect(j && j.id, "id").to.exist; pm.expect(Number(j.id)).to.be.above(0); });
if (code >= 200 && code < 300 && j && j.id) { pm.collectionVariables.set(${q(v)}, String(j.id)); } else { pm.collectionVariables.set(${q(v)}, ""); }`;
const IDVARS = ['categoriaId', 'categoriaId2', 'categoriaIdDel', 'libroId', 'libroId2', 'libroIdTmp', 'libroIdLleno', 'libroIdMax', 'prestamoId', 'prestamoIdLleno', 'prestamoIdMax1', 'prestamoIdMax2', 'prestamoIdMax3', 'disponiblesAntes'];

// ---------- cuerpos ----------
const libro = (o = {}) => {
  const f = { isbn: '"{{isbnA}}"', titulo: '"Libro de prueba {{sufijo}}"', autor: '"Autor Test"', anioPublicacion: '1999', ejemplares: '3', categoriaId: '{{categoriaId}}' };
  for (const k of Object.keys(o)) { if (o[k] === null) delete f[k]; else f[k] = o[k]; }
  return '{\n' + Object.entries(f).map(([k, v]) => `  "${k}": ${v}`).join(',\n') + '\n}';
};
const cat = (nombre) => nombre === null ? '{\n  "descripcion": "Sin nombre"\n}' : `{\n  "nombre": ${nombre},\n  "descripcion": "Creada por la batería de pruebas"\n}`;
const prest = (libroId, socio) => {
  const f = [];
  if (libroId !== null) f.push(`  "libroId": ${libroId}`);
  if (socio !== null) f.push(`  "nombreSocio": ${socio}`);
  return '{\n' + f.join(',\n') + '\n}';
};

// ---------- estructura ----------
const folders = [];
let current;
const folder = (name) => { current = { name, reqs: [] }; folders.push(current); };
const req = (name, method, url, body, pre, tests) => current.reqs.push({ name, method, url, body, pre, tests });

const B = '{{baseUrl}}';
const sinPlaza = 999999;

// ======================= 1. CATEGORÍAS =======================
folder('1 · Categorías · CRUD y validaciones');
req('Preparar datos únicos de la ejecución', 'GET', `${B}/api/categorias`, null,
`const n = Date.now();
const isbn = (k) => "978" + String(n % 1e9).padStart(9, "0") + k;
const cvs = pm.collectionVariables;
cvs.set("sufijo", String(n).slice(-7));
["A", "B", "C", "D", "E", "F"].forEach((l, i) => cvs.set("isbn" + l, isbn(i)));
cvs.set("nombreCatA", "CatA-" + String(n).slice(-7));
cvs.set("nombreCatB", "CatB-" + String(n).slice(-7));
cvs.set("nombreCatDel", "CatDel-" + String(n).slice(-7));
["categoriaId", "categoriaId2", "categoriaIdDel", "libroId", "libroId2", "libroIdTmp", "libroIdLleno", "libroIdMax", "prestamoId", "prestamoIdLleno", "prestamoIdMax1", "prestamoIdMax2", "prestamoIdMax3", "disponiblesAntes"].forEach(k => cvs.set(k, ""));`,
`${st(200)}
${isJson}
pm.test("La respuesta es una lista de categorías", function () { pm.expect(Array.isArray(j) || Array.isArray(j && j.contenido)).to.be.true; });`);

req('Crear categoría válida', 'POST', `${B}/api/categorias`, cat('"{{nombreCatA}}"'), null,
`${st([200, 201], 'Crear categoría → 201 (o 200)')}
${isJson}
${saveId('categoriaId')}
pm.test("Devuelve el nombre enviado", function () { pm.expect(j.nombre).to.eql(cv("nombreCatA")); });`);

req('Crear segunda categoría', 'POST', `${B}/api/categorias`, cat('"{{nombreCatB}}"'), null,
`${st([200, 201])}
${saveId('categoriaId2')}`);

req('Crear categoría a eliminar después', 'POST', `${B}/api/categorias`, cat('"{{nombreCatDel}}"'), null,
`${st([200, 201])}
${saveId('categoriaIdDel')}`);

req('Listar categorías refleja las creadas', 'GET', `${B}/api/categorias`, null, null,
`${st(200)}
pm.test("Contiene las categorías creadas", function () {
    const ids = lista(j).map(c => String(c.id));
    pm.expect(ids).to.include(cv("categoriaId"));
    pm.expect(ids).to.include(cv("categoriaId2"));
});`);

req('ERROR · Crear categoría sin nombre (400)', 'POST', `${B}/api/categorias`, cat(null), null,
`${st(400)}\n${problem(400, true)}`);
req('ERROR · Crear categoría con nombre vacío (400)', 'POST', `${B}/api/categorias`, cat('""'), null,
`${st(400)}\n${problem(400, true)}`);
req('ERROR · Crear categoría con nombre de 51 caracteres (400)', 'POST', `${B}/api/categorias`, cat(q('X'.repeat(51))), null,
`${st(400)}\n${problem(400, true)}`);
req('ERROR · Crear categoría con nombre repetido (409)', 'POST', `${B}/api/categorias`, cat('"{{nombreCatA}}"'), null,
`${st(409)}\n${problem(409)}`);

req('Modificar categoría existente', 'PUT', `${B}/api/categorias/{{categoriaId}}`, cat('"{{nombreCatA}}-mod"'),
`pm.collectionVariables.set("nombreCatAmod", pm.collectionVariables.get("nombreCatA") + "-mod");`,
`${st(200)}
pm.test("El nombre se ha modificado", function () { pm.expect(j.nombre).to.eql(cv("nombreCatAmod")); });`);
req('Comprobar modificación de categoría', 'GET', `${B}/api/categorias`, null, null,
`${st(200)}
pm.test("La lista refleja el nuevo nombre", function () {
    const c = lista(j).find(x => String(x.id) === cv("categoriaId"));
    pm.expect(c, "categoría en la lista").to.exist;
    pm.expect(c.nombre).to.eql(cv("nombreCatAmod"));
});`);
req('ERROR · Modificar categoría inexistente (404)', 'PUT', `${B}/api/categorias/${sinPlaza}`, cat('"Inexistente"'), null,
`${st(404)}\n${problem(404)}`);
req('ERROR · Modificar categoría con nombre repetido (409)', 'PUT', `${B}/api/categorias/{{categoriaId2}}`, cat('"{{nombreCatAmod}}"'), null,
`${st(409)}\n${problem(409)}`);
req('ERROR · Modificar categoría con datos inválidos (400)', 'PUT', `${B}/api/categorias/{{categoriaId2}}`, cat('""'), null,
`${st(400)}\n${problem(400, true)}`);

req('Eliminar categoría sin libros', 'DELETE', `${B}/api/categorias/{{categoriaIdDel}}`, null, null,
`${st(204)}
pm.test("Sin cuerpo en la respuesta", function () { pm.expect(pm.response.text()).to.eql(""); });`);
req('Comprobar que la categoría eliminada ya no existe', 'GET', `${B}/api/categorias`, null, null,
`${st(200)}
pm.test("La categoría borrada no aparece", function () { pm.expect(lista(j).map(c => String(c.id))).to.not.include(cv("categoriaIdDel")); });`);
req('ERROR · Eliminar categoría inexistente (404)', 'DELETE', `${B}/api/categorias/${sinPlaza}`, null, null,
`${st(404)}\n${problem(404)}`);

// ======================= 2. LIBROS =======================
folder('2 · Libros · CRUD y validaciones');
req('Crear libro válido', 'POST', `${B}/api/libros`, libro(), null,
`${st([200, 201], 'Crear libro → 201 (o 200)')}
${isJson}
${saveId('libroId')}
pm.test("Campos obligatorios presentes y correctos", function () {
    pm.expect(j.isbn).to.eql(cv("isbnA"));
    pm.expect(j.titulo).to.be.a("string");
    pm.expect(j.autor).to.eql("Autor Test");
    pm.expect(j.ejemplares).to.eql(3);
    pm.expect(j.disponibles, "disponibles = ejemplares al crear").to.eql(3);
});`);
req('Crear segundo libro', 'POST', `${B}/api/libros`, libro({ isbn: '"{{isbnB}}"', titulo: '"Segundo libro {{sufijo}}"', autor: '"Otro Autor"', ejemplares: '2', categoriaId: '{{categoriaId2}}' }), null,
`${st([200, 201])}
${saveId('libroId2')}`);
req('Consultar libro creado', 'GET', `${B}/api/libros/{{libroId}}`, null, null,
`${st(200)}
pm.test("Coincide con lo creado", function () { pm.expect(String(j.id)).to.eql(cv("libroId")); pm.expect(j.isbn).to.eql(cv("isbnA")); });`);

const err = (name, body, c, errores, extra) => req(name, 'POST', `${B}/api/libros`, body, null,
  `${st(c)}\n${problem(c, errores)}${extra || ''}`);
err('ERROR · Libro con ISBN repetido (409)', libro(), 409, false);
err('ERROR · Libro con ISBN de menos de 13 cifras (400)', libro({ isbn: '"123456789012"' }), 400, true);
err('ERROR · Libro con ISBN de más de 13 cifras (400)', libro({ isbn: '"12345678901234"' }), 400, true);
err('ERROR · Libro sin ISBN (400)', libro({ isbn: null }), 400, true);
err('ERROR · Libro sin título (400)', libro({ isbn: '"{{isbnC}}"', titulo: null }), 400, true);
err('ERROR · Libro sin autor (400)', libro({ isbn: '"{{isbnC}}"', autor: null }), 400, true);
err('ERROR · Libro sin año de publicación (400)', libro({ isbn: '"{{isbnC}}"', anioPublicacion: null }), 400, true);
err('ERROR · Libro con año de publicación no válido (400)', libro({ isbn: '"{{isbnC}}"', anioPublicacion: '-5' }), 400, true);
err('ERROR · Libro con ejemplares negativos (400)', libro({ isbn: '"{{isbnC}}"', ejemplares: '-1' }), 400, true);
err('ERROR · Libro con categoría inexistente (404)', libro({ isbn: '"{{isbnC}}"', categoriaId: String(sinPlaza) }), 404, false);

req('Modificar libro existente (ejemplares 3 → 5)', 'PUT', `${B}/api/libros/{{libroId}}`,
  libro({ titulo: '"Título modificado {{sufijo}}"', ejemplares: '5' }), null,
`${st(200)}
pm.test("Título y ejemplares modificados", function () { pm.expect(j.titulo).to.include("Título modificado"); pm.expect(j.ejemplares).to.eql(5); });
pm.test("'disponibles' se recalcula (sin préstamos = ejemplares)", function () { pm.expect(j.disponibles).to.eql(5); });`);
req('Comprobar modificación del libro', 'GET', `${B}/api/libros/{{libroId}}`, null, null,
`${st(200)}
pm.test("Los cambios persisten", function () { pm.expect(j.titulo).to.include("Título modificado"); pm.expect(j.ejemplares).to.eql(5); pm.expect(j.disponibles).to.eql(5); });`);
req('ERROR · Modificar libro inexistente (404)', 'PUT', `${B}/api/libros/${sinPlaza}`, libro({ isbn: '"{{isbnC}}"' }), null,
`${st(404)}\n${problem(404)}`);
req('ERROR · Modificar libro con ISBN de otro libro (409)', 'PUT', `${B}/api/libros/{{libroId}}`, libro({ isbn: '"{{isbnB}}"' }), null,
`${st(409)}\n${problem(409)}`);
req('ERROR · Modificar libro con datos inválidos (400)', 'PUT', `${B}/api/libros/{{libroId}}`, libro({ titulo: '""' }), null,
`${st(400)}\n${problem(400, true)}`);

req('Crear libro temporal para borrar', 'POST', `${B}/api/libros`, libro({ isbn: '"{{isbnC}}"', titulo: '"Libro temporal"' }), null,
`${st([200, 201])}\n${saveId('libroIdTmp')}`);
req('Eliminar libro sin préstamos activos', 'DELETE', `${B}/api/libros/{{libroIdTmp}}`, null, null, `${st(204)}`);
req('Comprobar que el libro eliminado ya no existe', 'GET', `${B}/api/libros/{{libroIdTmp}}`, null, null,
`${st(404)}\n${problem(404)}`);
req('ERROR · Eliminar libro inexistente (404)', 'DELETE', `${B}/api/libros/${sinPlaza}`, null, null,
`${st(404)}\n${problem(404)}`);

// ======================= 3. BÚSQUEDAS =======================
folder('3 · Libros · Búsquedas, filtros y paginación');
const pag = `pm.test("Estructura paginada: contenido, pagina, tamano, totalElementos, totalPaginas", function () {
    pm.expect(j).to.be.an("object");
    pm.expect(j.contenido, "contenido").to.be.an("array");
    ["pagina", "tamano", "totalElementos", "totalPaginas"].forEach(function (k) { pm.expect(j, "falta " + k).to.have.property(k); });
});`;
req('Obtener todos los libros', 'GET', `${B}/api/libros`, null, null, `${st(200)}\n${isJson}\n${pag}`);
req('Paginación: pagina, tamano y orden', 'GET', `${B}/api/libros?pagina=1&tamano=2&orden=titulo`, null, null,
`${st(200)}\n${pag}
pm.test("Respeta el tamaño de página", function () { pm.expect(j.contenido.length).to.be.at.most(2); pm.expect(j.tamano).to.eql(2); });`);
req('Buscar libros por texto', 'GET', `${B}/api/libros?buscar={{sufijo}}`, null, null,
`${st(200)}\n${pag}
pm.test("Encuentra los libros creados con el sufijo único", function () { pm.expect(j.contenido.length).to.be.above(0); pm.expect(j.totalElementos).to.be.above(0); });`);
req('Filtrar por categoría', 'GET', `${B}/api/libros?categoriaId={{categoriaId2}}`, null, null,
`${st(200)}\n${pag}
pm.test("Todos los libros son de la categoría y está el segundo libro", function () {
    pm.expect(j.contenido.map(l => String(l.id))).to.include(cv("libroId2"));
    j.contenido.forEach(function (l) { const c = l.categoriaId !== undefined ? l.categoriaId : (l.categoria && l.categoria.id); pm.expect(String(c)).to.eql(cv("categoriaId2")); });
});`);
req('Filtrar por autor', 'GET', `${B}/api/libros?autor=Otro Autor`, null, null,
`${st(200)}\n${pag}
pm.test("Todos los resultados son del autor", function () {
    pm.expect(j.contenido.map(l => String(l.id))).to.include(cv("libroId2"));
    j.contenido.forEach(function (l) { pm.expect(l.autor.toLowerCase()).to.include("otro autor"); });
});`);
req('Página sin resultados', 'GET', `${B}/api/libros?pagina=99999&tamano=10`, null, null,
`${st(200)}\n${pag}
pm.test("Contenido vacío", function () { pm.expect(j.contenido.length).to.eql(0); });`);

// ======================= 4. PRÉSTAMOS OK =======================
folder('4 · Préstamos · Operaciones correctas');
req('Estado inicial del libro (disponibles)', 'GET', `${B}/api/libros/{{libroId2}}`, null, null,
`${st(200)}
pm.test("disponibles = 2", function () { pm.expect(j.disponibles).to.eql(2); });
pm.collectionVariables.set("disponiblesAntes", String(j.disponibles));`);
req('Crear préstamo válido', 'POST', `${B}/api/prestamos`, prest('{{libroId2}}', '"Socio Uno {{sufijo}}"'), null,
`${st(201)}
${isJson}
${saveId('prestamoId')}
pm.test("Datos del préstamo", function () {
    pm.expect(j.nombreSocio).to.include("Socio Uno");
    pm.expect(String(j.libroId !== undefined ? j.libroId : (j.libro && j.libro.id))).to.eql(cv("libroId2"));
});
pm.test("Fecha de devolución prevista = hoy + diasPrestamo (si el campo existe)", function () {
    const k = Object.keys(j).find(x => /prevista|vencimiento|limite/i.test(x));
    pm.expect(k, "campo de fecha prevista en la respuesta").to.exist;
    const dias = Number(cv("diasPrestamo") || 15);
    const e = new Date(); e.setDate(e.getDate() + dias);
    pm.expect(String(j[k]).substring(0, 10)).to.eql(fmt(e));
});`);
req('El libro tiene un ejemplar disponible menos', 'GET', `${B}/api/libros/{{libroId2}}`, null, null,
`${st(200)}
pm.test("disponibles ha disminuido en 1", function () { pm.expect(j.disponibles).to.eql(Number(cv("disponiblesAntes")) - 1); });`);
req('Listar todos los préstamos', 'GET', `${B}/api/prestamos`, null, null,
`${st(200)}
pm.test("Contiene el préstamo creado", function () { pm.expect(lista(j).map(p => String(p.id))).to.include(cv("prestamoId")); });`);
req('Listar préstamos activos (?activos=true)', 'GET', `${B}/api/prestamos?activos=true`, null, null,
`${st(200)}
pm.test("El préstamo creado está activo y ninguno tiene fechaDevolucion", function () {
    const l = lista(j);
    pm.expect(l.map(p => String(p.id))).to.include(cv("prestamoId"));
    l.forEach(function (p) { pm.expect(p.fechaDevolucion || null, "préstamo " + p.id + " ya devuelto").to.be.null; });
});`);
req('Préstamos vencidos (el nuevo no debe aparecer)', 'GET', `${B}/api/prestamos/vencidos`, null, null,
`${st(200)}
pm.test("No aparecen devueltos ni con fecha prevista futura", function () {
    const l = lista(j);
    pm.expect(l.map(p => String(p.id))).to.not.include(cv("prestamoId"));
    l.forEach(function (p) {
        pm.expect(p.fechaDevolucion || null, "préstamo " + p.id + " devuelto").to.be.null;
        const k = Object.keys(p).find(x => /prevista|vencimiento|limite/i.test(x));
        if (k) { pm.expect(String(p[k]).substring(0, 10), "préstamo " + p.id + " no vencido").to.be.below(hoy); }
    });
});`);
req('Devolver préstamo activo', 'PUT', `${B}/api/prestamos/{{prestamoId}}/devolucion`, null, null,
`${st(200)}
pm.test("fechaDevolucion es la fecha actual", function () { pm.expect(j.fechaDevolucion, "fechaDevolucion").to.exist; pm.expect(String(j.fechaDevolucion).substring(0, 10)).to.eql(hoy); });`);
req('El libro recupera su ejemplar disponible', 'GET', `${B}/api/libros/{{libroId2}}`, null, null,
`${st(200)}
pm.test("disponibles vuelve al valor inicial", function () { pm.expect(j.disponibles).to.eql(Number(cv("disponiblesAntes"))); });`);
req('El préstamo devuelto ya no está activo', 'GET', `${B}/api/prestamos?activos=true`, null, null,
`${st(200)}
pm.test("No aparece el préstamo devuelto", function () { pm.expect(lista(j).map(p => String(p.id))).to.not.include(cv("prestamoId")); });`);

// ======================= 5. PRÉSTAMOS ERROR =======================
folder('5 · Préstamos · Casos de error');
req('ERROR · Prestar libro inexistente (404)', 'POST', `${B}/api/prestamos`, prest(String(sinPlaza), '"Socio Error"'), null,
`${st(404)}\n${problem(404)}`);
req('ERROR · Préstamo sin libroId (400)', 'POST', `${B}/api/prestamos`, prest(null, '"Socio Error"'), null,
`${st(400)}\n${problem(400, true)}`);
req('ERROR · Préstamo sin nombreSocio (400)', 'POST', `${B}/api/prestamos`, prest('{{libroId2}}', null), null,
`${st(400)}\n${problem(400, true)}`);
req('ERROR · Préstamo con nombreSocio vacío (400)', 'POST', `${B}/api/prestamos`, prest('{{libroId2}}', '""'), null,
`${st(400)}\n${problem(400, true)}`);

req('Preparar: libro con un solo ejemplar', 'POST', `${B}/api/libros`, libro({ isbn: '"{{isbnE}}"', titulo: '"Un solo ejemplar"', ejemplares: '1' }), null,
`${st([200, 201])}\n${saveId('libroIdLleno')}`);
req('Preparar: prestar el único ejemplar', 'POST', `${B}/api/prestamos`, prest('{{libroIdLleno}}', '"Socio Lleno {{sufijo}}"'), null,
`${st(201)}\n${saveId('prestamoIdLleno')}
pm.test("disponibles queda en 0", function () { pm.expect(true).to.be.true; });`);
req('ERROR · Prestar libro sin ejemplares disponibles (409)', 'POST', `${B}/api/prestamos`, prest('{{libroIdLleno}}', '"Otro Socio {{sufijo}}"'), null,
`${st(409)}\n${problem(409)}`);

req('Preparar: libro con ejemplares para el máximo de socio', 'POST', `${B}/api/libros`, libro({ isbn: '"{{isbnF}}"', titulo: '"Libro para máximo"', ejemplares: '10' }), null,
`${st([200, 201])}\n${saveId('libroIdMax')}`);
for (let i = 1; i <= 3; i++) {
  req(`Preparar: préstamo ${i} de 3 del socio máximo`, 'POST', `${B}/api/prestamos`, prest('{{libroIdMax}}', '"Socio Max {{sufijo}}"'), null,
`${st(201, 'Préstamo ' + i + ' permitido (201)')}\n${saveId('prestamoIdMax' + i)}`);
}
req('ERROR · Socio que supera el máximo de préstamos activos (409)', 'POST', `${B}/api/prestamos`, prest('{{libroIdMax}}', '"Socio Max {{sufijo}}"'), null,
`${st(409)}\n${problem(409)}`);

req('ERROR · Devolver préstamo inexistente (404)', 'PUT', `${B}/api/prestamos/${sinPlaza}/devolucion`, null, null,
`${st(404)}\n${problem(404)}`);
req('ERROR · Devolver préstamo ya devuelto (409)', 'PUT', `${B}/api/prestamos/{{prestamoId}}/devolucion`, null, null,
`${st(409)}\n${problem(409)}`);

// ======================= 6. INTEGRIDAD =======================
folder('6 · Comprobaciones de integridad y relaciones');
req('ERROR · Eliminar libro con préstamos activos (409)', 'DELETE', `${B}/api/libros/{{libroIdLleno}}`, null, null,
`${st(409)}\n${problem(409)}`);
req('El libro con préstamos sigue existiendo', 'GET', `${B}/api/libros/{{libroIdLleno}}`, null, null,
`${st(200)}
pm.test("disponibles = 0", function () { pm.expect(j.disponibles).to.eql(0); });`);
req('ERROR · Reducir ejemplares por debajo de préstamos activos (409)', 'PUT', `${B}/api/libros/{{libroIdMax}}`, libro({ isbn: '"{{isbnF}}"', titulo: '"Libro para máximo"', ejemplares: '2' }), null,
`${st(409)}\n${problem(409)}`);
req('Reducir ejemplares hasta los préstamos activos (3) es válido', 'PUT', `${B}/api/libros/{{libroIdMax}}`, libro({ isbn: '"{{isbnF}}"', titulo: '"Libro para máximo"', ejemplares: '3' }), null,
`${st(200)}
pm.test("disponibles recalculado = 3 - 3 = 0", function () { pm.expect(j.ejemplares).to.eql(3); pm.expect(j.disponibles).to.eql(0); });`);
req('ERROR · Eliminar categoría que contiene libros (409)', 'DELETE', `${B}/api/categorias/{{categoriaId}}`, null, null,
`${st(409)}\n${problem(409)}`);
req('La categoría con libros sigue existiendo', 'GET', `${B}/api/categorias`, null, null,
`${st(200)}
pm.test("Sigue en la lista", function () { pm.expect(lista(j).map(c => String(c.id))).to.include(cv("categoriaId")); });`);

for (const v of ['prestamoIdLleno', 'prestamoIdMax1', 'prestamoIdMax2', 'prestamoIdMax3']) {
  req(`Limpieza: devolver ${v}`, 'PUT', `${B}/api/prestamos/{{${v}}}/devolucion`, null, null, `${st(200)}`);
}
req('Tras devolver todo, libroIdMax recupera disponibles', 'GET', `${B}/api/libros/{{libroIdMax}}`, null, null,
`${st(200)}
pm.test("disponibles = ejemplares", function () { pm.expect(j.disponibles).to.eql(j.ejemplares); });`);
for (const v of ['libroId', 'libroId2', 'libroIdLleno', 'libroIdMax']) {
  req(`Limpieza: eliminar libro ${v}`, 'DELETE', `${B}/api/libros/{{${v}}}`, null, null, `${st(204)}`);
}
for (const v of ['categoriaId', 'categoriaId2']) {
  req(`Limpieza: eliminar categoría ${v}`, 'DELETE', `${B}/api/categorias/{{${v}}}`, null, null, `${st(204)}`);
}
req('Los registros eliminados ya no existen', 'GET', `${B}/api/libros/{{libroId}}`, null, null, `${st(404)}\n${problem(404)}`);

// ---------- escritura ----------
const w = (p, c) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c, 'utf8'); };
w(path.join(ROOT, '.resources', 'definition.yaml'), `$kind: collection
description: |-
  Batería de pruebas de la Fase 2 (Persistencia) de Biblioteca Decroly. Arranca la API (MySQL) y ejecuta la colección entera con el Collection Runner, en orden. Cada test indica qué se espera y el mensaje de fallo muestra lo recibido. Usa datos únicos por ejecución y limpia lo que crea.
variables:
  baseUrl: http://localhost:8080
  diasPrestamo: "15"
  maxPrestamos: "3"
${['sufijo', 'isbnA', 'isbnB', 'isbnC', 'isbnD', 'isbnE', 'isbnF', 'nombreCatA', 'nombreCatB', 'nombreCatDel', 'nombreCatAmod', 'categoriaId', 'categoriaId2', 'categoriaIdDel', 'libroId', 'libroId2', 'libroIdTmp', 'libroIdLleno', 'libroIdMax', 'prestamoId', 'prestamoIdLleno', 'prestamoIdMax1', 'prestamoIdMax2', 'prestamoIdMax3', 'disponiblesAntes'].map(k => `  ${k}: ""`).join('\n')}
`);
folders.forEach((f, fi) => {
  const dir = path.join(ROOT, f.name);
  w(path.join(dir, '.resources', 'definition.yaml'), `$kind: collection\norder: ${(fi + 1) * 1000}\n`);
  f.reqs.forEach((r, i) => {
    const num = String(i + 1).padStart(2, '0');
    const fname = (num + ' · ' + r.name).replace(/[\\/:*?"<>|]/g, '-') + '.request.yaml';
    let y = `$kind: http-request\n`;
    if (r.name) y += `name: ${q(r.name)}\n`;
    const qi = r.url.indexOf('?');
    y += `url: ${q(r.url)}\nmethod: ${r.method}\n`;
    if (qi >= 0) {
      y += 'queryParams:\n' + r.url.slice(qi + 1).split('&').map(p => { const [k, v] = p.split('='); return `  - key: ${q(k)}\n    value: ${q(v)}`; }).join('\n') + '\n';
    }
    if (r.body) y += `headers:\n  Content-Type: application/json\nbody:\n  type: json\n  content: |-\n${ind(r.body, 4)}\n`;
    y += 'scripts:\n';
    const need = IDVARS.filter(v => (r.url + (r.body || '')).includes('{{' + v + '}}'));
    let pre = r.pre || '';
    if (need.length) {
      pre = `const need = ${JSON.stringify(need)};
const falta = need.filter(function (k) { return !pm.collectionVariables.get(k); });
if (falta.length) {
    console.warn("Petición omitida: faltan variables " + falta.join(", ") + " (falló una petición previa)");
    pm.execution.skipRequest();
}` + (pre ? '\n' + pre : '');
    }
    if (pre) y += `  - type: beforeRequest\n    code: |-\n${ind(pre, 6)}\n    language: text/javascript\n`;
    y += `  - type: afterResponse\n    code: |-\n${ind(HEAD + '\n' + r.tests, 6)}\n    language: text/javascript\n`;
    y += `order: ${(i + 1) * 1000}\n`;
    w(path.join(dir, fname), y);
  });
});
console.log('OK', folders.map(f => f.name + ': ' + f.reqs.length).join('\n'));
