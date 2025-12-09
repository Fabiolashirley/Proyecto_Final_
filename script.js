// Variables globales
let charts = {};
let data = {
    lagrange: [
        { x: 12, y: 22 },
        { x: 13, y: 24 },
        { x: 15, y: 28 },
        { x: 16, y: 26 }
    ],
    gauss: [
        [15, -3, -4, 12],
        [-3, 18, -6, 0],
        [-4, -6, 17, 9]
    ]
};

// Inicializar
window.onload = function() {
    initGauss();
    initLagrange();
    
    // Event listeners para actualización automática
    document.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', function() {
            const section = this.closest('.method-section').id;
            clearTimeout(window[`${section}Timeout`]);
            window[`${section}Timeout`] = setTimeout(() => {
                if (section === 'gauss') resolverGauss();
                else if (section === 'euler') resolverEuler();
                else resolverLagrange();
            }, 500);
        });
    });
};

// Navegación
function mostrarMetodo(metodo) {
    document.querySelectorAll('.method-section, .nav-btn').forEach(el => {
        el.classList.remove('active');
    });
    
    document.getElementById(metodo).classList.add('active');
    event.currentTarget.classList.add('active');
    
    if (metodo === 'gauss') initGauss();
    else if (metodo === 'euler') resolverEuler();
    else initLagrange();
}

// ========== GAUSS ==========
function initGauss() {
    const container = document.getElementById('gauss-matrix');
    container.innerHTML = '';
    
    data.gauss.forEach((row, i) => {
        const div = document.createElement('div');
        div.className = 'eq-row';
        div.innerHTML = `
            <input class="coeff-input" data-row="${i}" data-col="0" value="${row[0]}">
            <span>I₁</span>
            <span>+</span>
            <input class="coeff-input" data-row="${i}" data-col="1" value="${row[1]}">
            <span>I₂</span>
            <span>+</span>
            <input class="coeff-input" data-row="${i}" data-col="2" value="${row[2]}">
            <span>I₃</span>
            <span>=</span>
            <input class="coeff-input" data-row="${i}" data-col="3" value="${row[3]}">
        `;
        container.appendChild(div);
    });
    
    resolverGauss();
}

function generarCircuitoAleatorio() {
    data.gauss = Array(3).fill().map(() => 
        Array(4).fill().map(() => Math.round((Math.random() * 30 - 10) * 10) / 10)
    );
    initGauss();
}

function getGaussMatrix() {
    const inputs = document.querySelectorAll('#gauss-matrix .coeff-input');
    const matrix = [[], [], []];
    
    inputs.forEach(input => {
        const row = parseInt(input.dataset.row);
        const col = parseInt(input.dataset.col);
        matrix[row][col] = parseFloat(input.value) || 0;
    });
    
    return {
        A: matrix.map(row => row.slice(0, 3)),
        B: matrix.map(row => row[3])
    };
}

function resolverGauss() {
    showLoading('gauss');
    
    setTimeout(() => {
        const { A, B } = getGaussMatrix();
        const n = 3;
        
        // Matriz aumentada
        let M = A.map((row, i) => [...row, B[i]]);
        
        // Eliminación de Gauss
        for (let i = 0; i < n; i++) {
            // Pivote
            if (Math.abs(M[i][i]) < 1e-10) {
                showError('gauss', 'Sistema singular - ajuste los coeficientes');
                return;
            }
            
            // Normalizar
            const pivot = M[i][i];
            for (let j = i; j <= n; j++) M[i][j] /= pivot;
            
            // Eliminar otras filas
            for (let k = 0; k < n; k++) {
                if (k !== i) {
                    const factor = M[k][i];
                    for (let j = i; j <= n; j++) {
                        M[k][j] -= factor * M[i][j];
                    }
                }
            }
        }
        
        // Solución
        const x = M.map(row => row[3]);
        
        // Mostrar resultados
        document.getElementById('result-i1').textContent = x[0].toFixed(4) + ' A';
        document.getElementById('result-i2').textContent = x[1].toFixed(4) + ' A';
        document.getElementById('result-i3').textContent = x[2].toFixed(4) + ' A';
        
        // Actualizar tabla de verificación
        updateGaussTable(A, B, x);
        
        // Actualizar gráfico
        updateGaussChart(x);
        
        hideLoading('gauss');
        showResults('gauss');
    }, 300);
}

function updateGaussTable(A, B, x) {
    const tbody = document.querySelector('#table-gauss tbody');
    tbody.innerHTML = '';
    
    A.forEach((row, i) => {
        const calc = row[0]*x[0] + row[1]*x[1] + row[2]*x[2];
        const error = Math.abs(calc - B[i]);
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${row[0]}·I₁ + ${row[1]}·I₂ + ${row[2]}·I₃</td>
            <td>${calc.toFixed(4)}</td>
            <td>${B[i]}</td>
            <td style="color: ${error > 0.001 ? '#ff6b6b' : '#4cc9f0'}">${error.toFixed(6)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function updateGaussChart(corrientes) {
    const ctx = document.getElementById('chart-gauss').getContext('2d');
    
    if (charts.gauss) charts.gauss.destroy();
    
    charts.gauss = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Malla 1 (I₁)', 'Malla 2 (I₂)', 'Malla 3 (I₃)'],
            datasets: [{
                label: 'Corrientes (Amperios)',
                data: corrientes,
                backgroundColor: [
                    'rgba(67, 97, 238, 0.8)',
                    'rgba(247, 37, 133, 0.8)',
                    'rgba(76, 201, 240, 0.8)'
                ],
                borderColor: [
                    'rgb(67, 97, 238)',
                    'rgb(247, 37, 133)',
                    'rgb(76, 201, 240)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Amperios (A)'
                    }
                }
            }
        }
    });
}

// ========== EULER ==========
function resolverEuler() {
    showLoading('euler');
    
    setTimeout(() => {
        const y0 = parseFloat(document.getElementById('y0-euler').value) || 100;
        const k = parseFloat(document.getElementById('k-euler').value) || 0.1;
        const h = parseFloat(document.getElementById('h-euler').value) || 0.5;
        const tTotal = parseFloat(document.getElementById('t-euler').value) || 10;
        
        const n = Math.ceil(tTotal / h);
        const tiempos = [];
        const poblaciones = [];
        const tasas = [];
        const tabla = [];
        
        let t = 0, y = y0;
        
        for (let i = 0; i <= n; i++) {
            const tasa = k * y;
            tiempos.push(t);
            poblaciones.push(y);
            tasas.push(tasa);
            
            tabla.push({
                iteracion: i,
                tiempo: t,
                poblacion: y,
                incremento: i === 0 ? 0 : k * poblaciones[i-1] * h,
                tasa: tasa
            });
            
            if (i < n) {
                y = y + h * tasa;
                t += h;
            }
        }
        
        // Actualizar resumen
        const crecimiento = ((poblaciones[n] - y0) / y0 * 100).toFixed(1);
        document.getElementById('pop-final').textContent = Math.round(poblaciones[n]);
        document.getElementById('growth-total').textContent = crecimiento + '%';
        document.getElementById('rate-final').textContent = tasas[n].toFixed(2);
        
        // Actualizar tabla
        updateEulerTable(tabla);
        
        // Actualizar gráficos
        updateEulerCharts(tiempos, poblaciones, tasas);
        
        hideLoading('euler');
        showResults('euler');
    }, 300);
}

function updateEulerTable(datos) {
    const tbody = document.querySelector('#table-euler tbody');
    tbody.innerHTML = '';
    
    // Mostrar cada 2 iteraciones para no saturar
    datos.forEach((fila, i) => {
        if (i % 2 === 0 || i === datos.length - 1) {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${fila.iteracion}</td>
                <td>${fila.tiempo.toFixed(2)}</td>
                <td><strong>${fila.poblacion.toFixed(2)}</strong></td>
                <td>${fila.incremento.toFixed(2)}</td>
                <td>${fila.tasa.toFixed(2)}</td>
            `;
            tbody.appendChild(tr);
        }
    });
}

function updateEulerCharts(tiempos, poblaciones, tasas) {
    // Gráfico principal
    const ctx1 = document.getElementById('chart-euler').getContext('2d');
    if (charts.euler) charts.euler.destroy();
    
    charts.euler = new Chart(ctx1, {
        type: 'line',
        data: {
            labels: tiempos.map(t => t.toFixed(1)),
            datasets: [{
                label: 'Población',
                data: poblaciones,
                borderColor: 'rgb(247, 37, 133)',
                backgroundColor: 'rgba(247, 37, 133, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            scales: {
                x: { title: { display: true, text: 'Tiempo (horas)' } },
                y: { title: { display: true, text: 'Población' }, beginAtZero: true }
            }
        }
    });
    
    // Gráfico de tasas
    const ctx2 = document.getElementById('chart-euler-rate').getContext('2d');
    if (charts.eulerRate) charts.eulerRate.destroy();
    
    charts.eulerRate = new Chart(ctx2, {
        type: 'bar',
        data: {
            labels: tiempos.map(t => t.toFixed(1)),
            datasets: [{
                label: 'Tasa de crecimiento',
                data: tasas,
                backgroundColor: 'rgba(76, 201, 240, 0.6)'
            }]
        },
        options: {
            responsive: true,
            scales: {
                x: { title: { display: true, text: 'Tiempo (horas)' } },
                y: { title: { display: true, text: 'Bacterias/hora' }, beginAtZero: true }
            }
        }
    });
}

// ========== LAGRANGE ==========
function initLagrange() {
    const container = document.getElementById('lagrange-data-grid');
    container.innerHTML = '';
    
    data.lagrange.forEach((punto, i) => {
        const div = document.createElement('div');
        div.className = 'data-point';
        div.innerHTML = `
            <div class="data-input-group">
                <label>Hora ${i+1}:</label>
                <input type="number" class="lagrange-x" data-index="${i}" 
                       value="${punto.x}" step="0.1" min="0" max="24">
            </div>
            <div class="data-input-group">
                <label>Temp (°C):</label>
                <input type="number" class="lagrange-y" data-index="${i}" 
                       value="${punto.y}" step="0.1" min="-50" max="50">
            </div>
        `;
        container.appendChild(div);
    });
    
    resolverLagrange();
}

function añadirPunto() {
    const last = data.lagrange[data.lagrange.length - 1];
    data.lagrange.push({ 
        x: Math.min(24, last.x + 1), 
        y: last.y + (Math.random() * 4 - 2) 
    });
    initLagrange();
}

function generarDatosAleatorios() {
    data.lagrange = [];
    for (let i = 0; i < 5; i++) {
        data.lagrange.push({
            x: 8 + i * 4,
            y: 15 + Math.random() * 15
        });
    }
    initLagrange();
}

function getLagrangeData() {
    const puntos = [];
    document.querySelectorAll('.data-point').forEach((point, i) => {
        const xInput = point.querySelector('.lagrange-x');
        const yInput = point.querySelector('.lagrange-y');
        
        if (xInput && yInput) {
            const x = parseFloat(xInput.value);
            const y = parseFloat(yInput.value);
            
            if (!isNaN(x) && !isNaN(y)) {
                puntos.push({ x, y });
            }
        }
    });
    
    // Ordenar por x
    return puntos.sort((a, b) => a.x - b.x);
}

function calcularPolinomioLagrange(puntos, x) {
    let resultado = 0;
    const coeficientes = [];
    
    for (let i = 0; i < puntos.length; i++) {
        let li = 1;
        
        for (let j = 0; j < puntos.length; j++) {
            if (i !== j) {
                li *= (x - puntos[j].x) / (puntos[i].x - puntos[j].x);
            }
        }
        
        const contribucion = puntos[i].y * li;
        resultado += contribucion;
        
        coeficientes.push({
            punto: i + 1,
            x: puntos[i].x,
            y: puntos[i].y,
            li: li,
            contribucion: contribucion
        });
    }
    
    return { resultado, coeficientes };
}

function resolverLagrange() {
    showLoading('lagrange');
    
    setTimeout(() => {
        const puntos = getLagrangeData();
        const xp = parseFloat(document.getElementById('x-lagrange').value) || 14.5;
        
        if (puntos.length < 2) {
            showError('lagrange', 'Se necesitan mínimo 2 puntos de medición');
            return;
        }
        
        // Calcular interpolación
        const { resultado, coeficientes } = calcularPolinomioLagrange(puntos, xp);
        
        // Calcular error estimado
        let error = 0;
        if (puntos.length >= 2) {
            // Error basado en diferencias entre puntos cercanos
            const diferencias = [];
            for (let i = 0; i < puntos.length - 1; i++) {
                diferencias.push(Math.abs(puntos[i+1].y - puntos[i].y));
            }
            error = (diferencias.reduce((a, b) => a + b, 0) / diferencias.length) * 0.2;
        }
        
        // Mostrar resultados
        document.getElementById('interp-value').textContent = resultado.toFixed(2);
        document.getElementById('interp-time').textContent = xp;
        document.getElementById('interp-error').textContent = error.toFixed(2);
        
        // Actualizar tabla
        updateLagrangeTable(coeficientes, xp);
        
        // Actualizar gráfico
        updateLagrangeChart(puntos, xp, resultado);
        
        hideLoading('lagrange');
        showResults('lagrange');
    }, 300);
}

function updateLagrangeTable(coeficientes, xp) {
    const tbody = document.querySelector('#table-lagrange tbody');
    tbody.innerHTML = '';
    
    coeficientes.forEach(coef => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>P${coef.punto}</td>
            <td>${coef.x.toFixed(1)} h</td>
            <td>${coef.y.toFixed(1)}°C</td>
            <td>l${coef.punto}(${xp}) = ${coef.li.toFixed(4)}</td>
            <td>${coef.contribucion.toFixed(2)}°C</td>
        `;
        tbody.appendChild(tr);
    });
    
    // Agregar fila de suma
    const sumaTr = document.createElement('tr');
    sumaTr.style.backgroundColor = 'rgba(76, 201, 240, 0.1)';
    const suma = coeficientes.reduce((sum, coef) => sum + coef.contribucion, 0);
    sumaTr.innerHTML = `
        <td colspan="4" style="text-align: right; font-weight: bold;">SUMA TOTAL:</td>
        <td style="font-weight: bold; color: #4cc9f0;">${suma.toFixed(2)}°C</td>
    `;
    tbody.appendChild(sumaTr);
}

function updateLagrangeChart(puntos, xp, yp) {
    const ctx = document.getElementById('chart-lagrange').getContext('2d');
    
    if (charts.lagrange) charts.lagrange.destroy();
    
    // Generar curva del polinomio
    const curvaX = [];
    const curvaY = [];
    
    const xMin = Math.max(0, Math.min(...puntos.map(p => p.x)) - 2);
    const xMax = Math.min(24, Math.max(...puntos.map(p => p.x)) + 2);
    
    for (let x = xMin; x <= xMax; x += 0.1) {
        const { resultado } = calcularPolinomioLagrange(puntos, x);
        curvaX.push(x);
        curvaY.push(resultado);
    }
    
    charts.lagrange = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Mediciones',
                    data: puntos.map(p => ({x: p.x, y: p.y})),
                    backgroundColor: 'rgb(247, 37, 133)',
                    borderColor: 'rgb(247, 37, 133)',
                    pointRadius: 8
                },
                {
                    label: 'Polinomio interpolante',
                    data: curvaX.map((x, i) => ({x: x, y: curvaY[i]})),
                    borderColor: 'rgb(67, 97, 238)',
                    backgroundColor: 'rgba(67, 97, 238, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    showLine: true,
                    pointRadius: 0
                },
                {
                    label: 'Punto interpolado',
                    data: [{x: xp, y: yp}],
                    backgroundColor: 'rgb(76, 201, 240)',
                    borderColor: 'white',
                    borderWidth: 2,
                    pointRadius: 10
                }
            ]
        },
        options: {
            responsive: true,
            scales: {
                x: {
                    type: 'linear',
                    min: xMin,
                    max: xMax,
                    title: {
                        display: true,
                        text: 'Hora del día'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Temperatura (°C)'
                    }
                }
            }
        }
    });
}

// ========== FUNCIONES AUXILIARES ==========
function showLoading(section) {
    document.getElementById(`loading-${section}`).style.display = 'block';
    document.getElementById(`results-${section}`).classList.remove('active');
}

function hideLoading(section) {
    document.getElementById(`loading-${section}`).style.display = 'none';
}

function showResults(section) {
    document.getElementById(`results-${section}`).classList.add('active');
}

function showError(section, msg) {
    const container = document.getElementById(`results-${section}`);
    container.innerHTML = `
        <h3 style="color: #ff6b6b;"><i class="fas fa-exclamation-triangle"></i> Error</h3>
        <p>${msg}</p>
    `;
    showResults(section);
}