document.addEventListener('DOMContentLoaded', () => {
    //renderCalendar(); // tanpa program, pakai default
    slider();
    
  });
  /*document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      alert('Halaman ini tidak bisa disimpan.');
    }
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.onkeydown = function(e) {
    if (e.keyCode === 123 || (e.ctrlKey && e.shiftKey && e.keyCode === 73)) {
      return false; // F12 atau Ctrl+Shift+I
    }
  };*/

function slider(){
    const slides = document.querySelectorAll('#heroSlider > div');
  let current = 0;

  setInterval(() => {
    slides[current].classList.remove('opacity-100');
    slides[current].classList.add('opacity-0');

    current = (current + 1) % slides.length;

    slides[current].classList.remove('opacity-0');
    slides[current].classList.add('opacity-100');
  }, 5000); // ganti slide setiap 5 detik
}
  
  // Close modal
function closeModal() {
    document.querySelector('.fixed').classList.add('hidden');
}

// Open modal
function openModal() {
    const modal = document.querySelector('.fixed');
    if (modal) {
        modal.classList.remove('hidden');
    }
}

// Add new Personal Best entry
function addPBEntry() {
    const container = document.getElementById('pbContainer');
    const entry = document.createElement('div');
    entry.className = 'flex items-center space-x-2 mb-2 pb-entry';
    entry.innerHTML = `
        <select class="w-40 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-yellow-500 focus:border-yellow-500 sm:text-sm">
            <option value="3">3K</option>
            <option value="5" selected>5K</option>
            <option value="10">10K</option>
            <option value="21.1">HM</option>
            <option value="42.2">FM</option>
        </select>
        <input placeholder="Waktu (HH:MM:SS)" class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-yellow-500 focus:border-yellow-500 sm:text-sm" type="text" value="">
        <button type="button" class="text-red-600 hover:text-red-700" onclick="this.parentElement.remove()">Hapus</button>
    `;
    container.appendChild(entry);
}

// Update Long Run day options based on selected training days
function updateLongRunDays() {
    const trainingDays = Array.from(document.querySelectorAll('input[type="checkbox"]:checked')).map(input => input.value);
    const longRunSelect = document.getElementById('hariLongRun');
    longRunSelect.innerHTML = '<option value="" disabled selected>Pilih dari hari latihan...</option>';
    trainingDays.forEach(day => {
        const option = document.createElement('option');
        option.value = day;
        option.textContent = day;
        longRunSelect.appendChild(option);
    });
    longRunSelect.disabled = trainingDays.length === 0;
}

// Generate running program
function generateProgram(event) {
    event.preventDefault();

    // Collect form data
    const formData = {
        umur: document.getElementById('umur').value,
        jenisKelamin: document.getElementById('jenisKelamin').value,
        runningExperience: document.getElementById('runningExperience').value,
        kemampuanLari: document.getElementById('kemampuanLari').value,
        riwayatCidera: document.getElementById('riwayatCidera').value,
        personalBests: Array.from(document.querySelectorAll('.pb-entry')).map(entry => ({
            distance: entry.children[0].value,
            time: entry.children[1].value
        })),
        jarakMingguan: parseFloat(document.getElementById('jarakMingguan').value),
        lariTerjauh: parseFloat(document.getElementById('lariTerjauh').value),
        tanggalMulai: document.getElementById('tanggalMulai').value,
        targetLatihan: document.getElementById('targetLatihan').value,
        targetRace: document.getElementById('targetRace').value,
        kebugaranFocus: document.getElementById('kebugaranFocus').value,
        trainingDays: Array.from(document.querySelectorAll('input[type="checkbox"]:checked')).map(input => input.value),
        hariLongRun: document.getElementById('hariLongRun').value,
        aksesTrek: document.getElementById('aksesTrek').value,
        catatanLain: document.getElementById('catatanLain').value,
        durasiMinggu: parseInt(document.getElementById('durasiMinggu').value, 10)
    };

    // Generate program
    const program = createRunningProgram(formData);

    // Simpan ke localStorage
    saveProgramToStorage({ formData, program });

    // Display program
    displayProgram(program);

    // Render calendar
    const calendar = document.getElementById('calendar');
    const rangeEl = document.getElementById('calendarRange');    
    
    if (calendar) calendar.innerHTML = '';
    if (calendarRange) calendarRange.innerHTML = '';
    renderCalendar(program, new Date(formData.tanggalMulai));

    // Show output table
    document.getElementById('output').classList.remove('hidden');
    document.querySelector('.fixed').classList.add('hidden');

    //scroll to calendar
    const container = document.getElementById('calendarContainer');
    if (container) {
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
        

    }
}

// Toggle Target Race visibility
document.addEventListener('DOMContentLoaded', () => {
    const targetSelect = document.getElementById('targetLatihan');
    const raceWrap = document.getElementById('targetRaceWrap');
    if (targetSelect && raceWrap) {
        const toggle = () => {
            if (targetSelect.value === 'Race Selanjutnya') raceWrap.classList.remove('hidden');
            else raceWrap.classList.add('hidden');
        };
        targetSelect.addEventListener('change', toggle);
        toggle();
    }
});

// Create running program based on form data
function createRunningProgram(data) {
    const program = [];
    let sessionNumber = 1;
    const startDate = new Date(data.tanggalMulai);
    const weeklyDistance = data.jarakMingguan;
    const longRunDay = data.hariLongRun;
    const hasTrackAccess = data.aksesTrek === 'Ya';
    const ability = data.kemampuanLari;
    const focus = data.kebugaranFocus;
    const selectedDays = data.trainingDays;
    const raceDistance = parseFloat(data.targetRace) || null;

    // Adjust weekly distance based on ability
    const distanceFactor = {
        Pemula: 0.7,
        Menengah: 1.0,
        Mahir: 1.3
    }[ability] || 1.0;

    // Training session types based on focus
    const sessionTypes = {
        'Jaga Kebugaran Umum': ['Easy Run', 'Interval', 'Tempo Run', 'Long Run'],
        'Tingkatkan Kecepatan Dasar': ['Interval', 'Fartlek', 'Tempo Run', 'Easy Run'],
        'Tambah Jarak Lari': ['Long Run', 'Easy Run', 'Progressive Run', 'Recovery Run']
    }[focus] || ['Easy Run', 'Interval', 'Long Run'];

    // Check for special notes (e.g., race on specific date)
    let raceDate = null;
    if (data.targetLatihan === 'Race Selanjutnya' && data.catatanLain.includes('race') && data.catatanLain.includes('Oktober')) {
        raceDate = new Date('2025-10-05');
    }

    const totalWeeks = Math.max(1, data.durasiMinggu || 4);

    // Hitung paces dari PB yang sesuai dengan target race atau PB pertama
    let paces = null;
    let targetPBDistance = raceDistance;
    let targetPBTime = null;
    if (data.personalBests && data.personalBests.length) {
        const matchingPB = data.personalBests.find(pb => parseFloat(pb.distance) === raceDistance);
        if (matchingPB && matchingPB.time) {
            targetPBDistance = parseFloat(matchingPB.distance);
            targetPBTime = matchingPB.time;
        } else if (data.personalBests[0].distance && data.personalBests[0].time) {
            targetPBDistance = parseFloat(data.personalBests[0].distance);
            targetPBTime = data.personalBests[0].time;
        }
        if (targetPBDistance && targetPBTime) {
            paces = calculatePaces(targetPBDistance, targetPBTime);
        }
    }

    // Adjust distances based on race distance
    let maxLongRun = data.lariTerjauh;
    if (raceDistance) {
        // Set maximum long run to 90% of race distance for HM and FM, 100% for 5K/10K
        maxLongRun = raceDistance >= 21.1 ? raceDistance * 0.9 : raceDistance;
        maxLongRun = Math.min(maxLongRun, data.lariTerjauh * 1.3);
    }

    // Generate program
    for (let week = 0; week < totalWeeks; week++) {
        const weekStart = new Date(startDate);
        weekStart.setDate(startDate.getDate() + week * 7);

        // Distribute weekly distance
        const sessionsPerWeek = Math.min(selectedDays.length, 5);
        const baseDistance = (weeklyDistance * distanceFactor) / sessionsPerWeek;
        let longRunDistance = Math.min(maxLongRun * (1 + week * 0.1), maxLongRun);

        // Adjust for taper phase (last 1-2 weeks)
        const phase = getProgramPhase(week, totalWeeks);
        if (phase === 'taper' && raceDistance) {
            longRunDistance *= 0.6; // Reduce long run distance in taper
        }

        // Tentukan 1-2 hari strength (gabung dengan rest atau easy run)
        const strengthDays = [];
        if (selectedDays.length >= 3) {
            strengthDays.push(1); // Hari kedua untuk strength
            if (selectedDays.length >= 5) strengthDays.push(3); // Tambah satu lagi jika banyak hari
        } else if (selectedDays.length >= 1) {
            strengthDays.push(0); // Hari pertama jika sedikit hari
        }

        // Rest day akan ditempatkan pada hari tidak dicentang (uncheckedDays)
        const restIndices = []; // tidak menaruh rest di hari latihan yang dicentang

        // Hitung hari tidak dicentang minggu ini
        const allDays = ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
        const uncheckedDays = allDays.filter(d => !selectedDays.includes(d));

        selectedDays.forEach((day, index) => {
            const currentDate = new Date(weekStart);
            const daysToAdd = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].indexOf(day);
            currentDate.setDate(weekStart.getDate() + daysToAdd);

            // Skip if race date and it's a race day
            if (raceDate && currentDate.toDateString() === raceDate.toDateString()) {
                program.push({
                    number: sessionNumber++,
                    date: currentDate.toLocaleDateString('id-ID'),
                    workout: `Race Day: ${raceDistance ? raceDistance + 'K' : 'Race'}`
                });
                return;
            }

            let workout = '';

            // Masukkan Rest Day
            if (restIndices.includes(index)) {
                workout = 'Rest Day';
                if (strengthDays.includes(index)) {
                    workout += ' + Strength Training: Core, glute, single-leg stability 30-45 menit';
                }
            } else if (day === longRunDay) {
                workout = `Long Run: ${longRunDistance.toFixed(1)} km${paces ? ` @ ${paces.easy}` : ''}`;
            } else {
                const sessionType = sessionTypes[index % sessionTypes.length];
                const phase = getProgramPhase(week, totalWeeks);
                let sessionDistance = baseDistance;

                // Adjust distances based on race distance
                if (raceDistance) {
                    sessionDistance = Math.min(baseDistance, raceDistance * 0.8);
                    if (phase === 'taper') sessionDistance *= 0.6;
                    else if (phase === 'peak') sessionDistance *= 1.1;
                }

                switch (sessionType) {
                    case 'Easy Run':
                        workout = `Easy Run: ${sessionDistance.toFixed(1)} km${paces ? ` @ ${paces.easy}` : ''}`;
                        if (strengthDays.includes(index)) {
                            workout += ' + Strength Training: Core, glute, single-leg stability 30-45 menit';
                        }
                        break;
                    case 'Interval':
                        if (hasTrackAccess) {
                            const reps = phase === 'peak' ? 6 : phase === 'build' ? 5 : 4;
                            const intervalDistance = raceDistance && raceDistance <= 10 ? 400 : 800;
                            workout = `Interval: ${reps}x${intervalDistance}m @ ~${paces ? (intervalDistance === 400 ? paces.interval400 : paces.interval800) : 'pace cepat'} min/km, ${intervalDistance === 400 ? '90s jog' : '2min rest'}`;
                        } else {
                            const reps = phase === 'peak' ? 12 : phase === 'build' ? 10 : 8;
                            workout = `Interval: ${reps}x400m @ ~${paces ? paces.interval400 : 'pace cepat'} min/km, 90s jog`;
                        }
                        break;
                    case 'Tempo Run':
                        const tempoKm = phase === 'peak' ? sessionDistance : phase === 'build' ? sessionDistance * 0.9 : sessionDistance * 0.8;
                        workout = `Tempo Run: ${tempoKm.toFixed(1)} km @ ${paces ? paces.tempo : 'pace tempo'}`;
                        break;
                    case 'Fartlek':
                        workout = `Fartlek: ${sessionDistance.toFixed(1)} km with 1min fast/1min slow`;
                        break;
                    case 'Progressive Run':
                        workout = `Progressive Run: ${sessionDistance.toFixed(1)} km, increase pace each km`;
                        break;
                    case 'Recovery Run':
                        let recFactor = 0.6;
                        if (phase === 'taper') recFactor = 0.5;
                        workout = `Recovery Run: ${(sessionDistance * recFactor).toFixed(1)} km`;
                        break;
                }
            }

            // Adjust for injury history
            if (data.riwayatCidera && workout.includes('Run')) {
                workout += ' (Low impact if needed)';
            }

            program.push({
                number: sessionNumber++,
                date: currentDate.toLocaleDateString('id-ID'),
                workout
            });
        });

        // Tambahkan Rest Day untuk hari yang tidak dicentang, dan sisipkan strength opsional
        uncheckedDays.forEach((uday, uidx) => {
            const currentDate = new Date(weekStart);
            const daysToAdd = ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'].indexOf(uday);
            currentDate.setDate(weekStart.getDate() + daysToAdd);
            let note = 'Rest Day';
            // best practice: strength 2x/minggu pada easy atau rest tergantung volume
            const shouldStrength = (selectedDays.length <= 3 && uidx === 0) || (selectedDays.length >= 4 && uidx === 0);
            if (shouldStrength) note += ' + Strength Training: Core, glute, single-leg stability 30-45 menit';
            program.push({
                number: sessionNumber++,
                date: currentDate.toLocaleDateString('id-ID'),
                workout: note
            });
        });
    }

    return program;
}

// Fase program: base, build, peak, taper
function getProgramPhase(currentWeek, totalWeeks) {
    const basePortion = Math.max(1, Math.round(totalWeeks * 0.25));
    const buildPortion = Math.max(1, Math.round(totalWeeks * 0.4));
    const peakPortion = Math.max(1, Math.round(totalWeeks * 0.2));
    const taperPortion = Math.max(1, totalWeeks - (basePortion + buildPortion + peakPortion));
    if (currentWeek < basePortion) return 'base';
    if (currentWeek < basePortion + buildPortion) return 'build';
    if (currentWeek < basePortion + buildPortion + peakPortion) return 'peak';
    return 'taper';
}

// Display program in table
function displayProgram(program) {
    const tableBody = document.getElementById('programTable');
    tableBody.innerHTML = '';
    program.forEach(session => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="border border-gray-300 p-2">${session.number}</td>
            <td class="border border-gray-300 p-2">${session.date}</td>
            <td class="border border-gray-300 p-2">${session.workout}</td>
        `;
        tableBody.appendChild(row);
    });
}

// Render Kalender 4 Minggu
function renderCalendar(program = [], startDate = new Date()) {

    const calendar = document.getElementById('calendar');
    const rangeEl = document.getElementById('calendarRange');
    if (!calendar) return;

    calendar.innerHTML = '';

    // Pemetaan tanggal -> aktivitas
    const dateToWorkouts = new Map();
    program.forEach(item => {
        dateToWorkouts.set(item.date, (dateToWorkouts.get(item.date) || []).concat(item.workout));
    });

    const daysNames = ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];

    const firstDay = getCalendarStartDate(startDate);
    const viewMonth = firstDay.getMonth();
    const viewYear = firstDay.getFullYear();
    rangeEl.textContent = `${firstDay.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`;

    // Tampilkan semua hari di bulan yang sedang dilihat
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    let cursor = new Date(viewYear, viewMonth, 1);
    for (let i = 0; i < daysInMonth; i++) {
        const d = new Date(cursor);
        const label = d.toLocaleDateString('id-ID');
        const dayName = daysNames[d.getDay() === 0 ? 6 : d.getDay() - 1];

        const cell = document.createElement('div');
        cell.className = `
            border border-gray-200 rounded p-2 min-h-[96px] bg-white
            transition-all duration-300 ease-in-out
            hover:scale-[1.02] hover:bg-red-500/10 hover:backdrop-blur-sm hover:shadow-md
            cursor-pointer
            `;
        cell.setAttribute('data-date', label);
        cell.setAttribute('ondragover', 'allowDrop(event)');
        cell.setAttribute('ondrop', 'drop(event)');


        const title = document.createElement('div');
        title.className = 'text-xs font-semibold text-gray-700 flex items-center justify-between';
        title.innerHTML = `<span>${dayName}</span><span>${d.getDate()}</span>`;
        cell.appendChild(title);

        const items = (dateToWorkouts.get(label) || []).concat(getManualActivitiesForDate(d));
        items.forEach(text => {
            const tag = document.createElement('div');
            let color = 'bg-yellow-50 text-yellow-800 border-yellow-200';
            if (text.includes('Rest Day') || text === 'Rest') color = 'bg-gray-50 text-gray-700 border-gray-200';
            if (text.includes('Strength')) color = 'bg-blue-50 text-blue-800 border-blue-200';
            if (text.includes('Race')) color = 'bg-red-50 text-red-800 border-red-200';
            tag.className = `mt-1 text-xs border rounded px-2 py-1 ${color}`;
            tag.textContent = text;
            tag.onclick = () => openDetailModal(d, text);
            cell.appendChild(tag);
        });

        cell.onclick = (e) => {
            if (e.target === cell) {
                openAddActivityModal(d);
            }
        };
        calendar.appendChild(cell);

        cursor.setDate(cursor.getDate() + 1);
    }
}

// Navigasi kalender per bulan
let calendarAnchor = null;
function getCalendarStartDate(programStart) {
    if (!calendarAnchor) {
        const d = new Date(programStart);
        d.setDate(1);
        calendarAnchor = d;
    }
    return new Date(calendarAnchor);
}
function calendarPrevMonth() {
    if (!calendarAnchor) return;
    calendarAnchor.setMonth(calendarAnchor.getMonth() - 1);
    const saved = loadProgramFromStorage();
    const startDate = saved?.formData?.tanggalMulai ? new Date(saved.formData.tanggalMulai) : new Date();
    const program = saved?.program || [];
    renderCalendar(program, startDate);
}
function calendarNextMonth() {
    if (!calendarAnchor) return;
    calendarAnchor.setMonth(calendarAnchor.getMonth() + 1);
    const saved = loadProgramFromStorage();
    const startDate = saved?.formData?.tanggalMulai ? new Date(saved.formData.tanggalMulai) : new Date();
    const program = saved?.program || [];
    renderCalendar(program, startDate);
}

// Aktivitas manual (modal)
function openAddActivityModal(date) {
    const modal = document.getElementById('activityModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    const input = document.getElementById('activityDate');
    input.value = (date || new Date()).toISOString().slice(0,10);
    document.getElementById('activityType').value = 'Run';
    document.getElementById('activityDesc').value = '';
}
function closeActivityModal() {
    const modal = document.getElementById('activityModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}
function saveManualActivity() {
    const dateStr = document.getElementById('activityDate').value;
    const type = document.getElementById('activityType').value;
    const desc = document.getElementById('activityDesc').value || type;
    const saved = loadProgramFromStorage() || {};
    const manual = saved.manual || [];
    manual.push({ date: dateStr, text: desc });
    saved.manual = manual;
    try { localStorage.setItem('runningProgram', JSON.stringify(saved)); } catch (e) {}
    closeActivityModal();
    const program = saved.program || [];
    const startDate = saved.formData ? new Date(saved.formData.tanggalMulai) : new Date();
    renderCalendar(program, startDate);
}
function getManualActivitiesForDate(dateObj) {
    const saved = loadProgramFromStorage();
    if (!saved || !saved.manual) return [];
    const idLocale = dateObj.toLocaleDateString('id-ID');
    const iso = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()).toISOString().slice(0,10);
    return saved.manual
        .filter(m => {
            if (m.date.includes('-')) {
                return m.date === iso;
            } else if (m.date.includes('/')) {
                const [d,mn,y] = m.date.split('/');
                const dt = new Date(parseInt(y), parseInt(mn)-1, parseInt(d));
                return dt.toLocaleDateString('id-ID') === idLocale;
            }
            return false;
        })
        .map(m => m.text);
}

// Modal detail aktivitas
function openDetailModal(dateObj, text) {
    const modal = document.getElementById('detailModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('detailDate').textContent = dateObj.toLocaleDateString('id-ID');
    document.getElementById('detailTitle').textContent = text;
    document.getElementById('detailEffect').textContent = getTrainingEffect(text);
}
function closeDetailModal() {
    const modal = document.getElementById('detailModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}
function getTrainingEffect(text) {
    const t = String(text).toLowerCase();
    if (t.includes('easy')) return 'Efek: Recovery dan aerobic base.';
    if (t.includes('tempo')) return 'Efek: Threshold dan ketahanan kecepatan.';
    if (t.includes('interval')) return 'Efek: VO2max dan kecepatan.';
    if (t.includes('progressive')) return 'Efek: Endurance dan kontrol pace.';
    if (t.includes('long run')) return 'Efek: Daya tahan aerobik.';
    if (t.includes('recovery')) return 'Efek: Pemulihan aktif.';
    if (t.includes('strength')) return 'Efek: Kekuatan otot dan pencegahan cedera.';
    if (t.includes('race')) return 'Efek: Kompetisi.';
    if (t.includes('rest')) return 'Efek: Pemulihan penuh.';
    return 'Efek: Latihan umum.';
}

// Reset program
function resetProgram() {
    const tableBody = document.getElementById('programTable');
    const output = document.getElementById('output');
    const calendar = document.getElementById('calendar');
    const rangeEl = document.getElementById('calendarRange');
    if (tableBody) tableBody.innerHTML = '';
    if (calendar) calendar.innerHTML = '';
    if (rangeEl) rangeEl.textContent = '';
    if (output) output.classList.add('hidden');
    localStorage.removeItem('runningProgram');
}

// ====== Storage ======
function saveProgramToStorage(payload) {
    try {
        const existing = loadProgramFromStorage() || {};
        const merged = { ...payload, manual: existing.manual || [] };
        localStorage.setItem('runningProgram', JSON.stringify(merged));
    } catch (e) {}
}

function loadProgramFromStorage() {
    try {
        const raw = localStorage.getItem('runningProgram');
        if (!raw) return null;
        return JSON.parse(raw);
    } catch (e) { return null; }
}

// Auto-load jika ada program tersimpan
document.addEventListener('DOMContentLoaded', () => {
    const saved = loadProgramFromStorage();
    if (saved && saved.program && saved.formData) {
        displayProgram(saved.program);
        renderCalendar(saved.program, new Date(saved.formData.tanggalMulai));
        const output = document.getElementById('output');
        if (output) output.classList.remove('hidden');
    }else{
        renderCalendar();
    }

    // Load blog posts
    loadLatestBlogs();
});

// ====== Paces ======
function calculatePaces(pbDistance, pbTime) {
    const timeParts = pbTime.split(':').map(Number);
    const totalSeconds = timeParts[0] * 3600 + timeParts[1] * 60 + (timeParts[2] || 0);
    const distanceKm = parseFloat(pbDistance) || 5;
    const basePaceSecPerKm = totalSeconds / distanceKm;
    const paces = {
        easy: (basePaceSecPerKm * 1.35) / 60, // Slower easy run (35% slower than race pace)
        tempo: (basePaceSecPerKm * 1.05) / 60, // Slightly slower tempo (5% slower)
        interval400: (basePaceSecPerKm * 0.92) / 60, // Slightly slower 400m
        interval800: (basePaceSecPerKm * 0.98) / 60, // Closer to 5K pace for 800m
        interval1000: (basePaceSecPerKm * 1.00) / 60, // 5K pace for 1000m
        interval1600: (basePaceSecPerKm * 1.02) / 60, // Slightly slower than 5K pace
        interval2000: (basePaceSecPerKm * 1.03) / 60, // Slightly slower than 5K pace
        interval3000: (basePaceSecPerKm * 1.05) / 60  // Slightly slower than 5K pace
    };
    for (let key in paces) {
        const minutes = Math.floor(paces[key]);
        const seconds = Math.round((paces[key] - minutes) * 60).toString().padStart(2, '0');
        paces[key] = `${minutes}:${seconds}`;
    }
    return paces;
}

// ====== Export ICS ======
function exportICS(platform) {
    const saved = loadProgramFromStorage();
    if (!saved || !saved.program || !saved.formData) {
        alert('Tidak ada program untuk diekspor. Silakan buat program terlebih dahulu.');
        return;
    }
    const { program, formData } = saved;
    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//ruanglari//Program Lari//ID'
    ];

    program.forEach(item => {
        const [d, m, y] = item.date.split('/');
        const dt = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        const dtStart = formatICSDate(dt);
        const dtEndDate = new Date(dt);
        dtEndDate.setHours(dtEndDate.getHours() + 1);
        const dtEnd = formatICSDate(dtEndDate);
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${dt.getTime()}-${item.number}@ruanglari`);
        lines.push(`DTSTAMP:${formatICSDate(new Date())}`);
        lines.push(`DTSTART:${dtStart}`);
        lines.push(`DTEND:${dtEnd}`);
        lines.push(`SUMMARY:${escapeICS(item.workout)}`);
        lines.push(`DESCRIPTION:${escapeICS(item.workout)}`);
        lines.push('END:VEVENT');
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const name = platform ? `program-lari-${platform}.ics` : 'program-lari.ics';
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 0);
}

function formatICSDate(date) {
    const pad = n => String(n).padStart(2, '0');
    return `${date.getUTCFullYear()}${pad(date.getUTCMonth()+1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function escapeICS(text) {
    return String(text).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

// Open share modal
function openShareModal() {
    const saved = loadProgramFromStorage();
    if (!saved || !saved.program || !saved.formData) {
        alert('Tidak ada program untuk di-share. Silakan buat program terlebih dahulu.');
        return;
    }

    const modal = document.getElementById('shareModal');
    const weekSelect = document.getElementById('weekSelect');
    
    if (!modal || !weekSelect) return;

    // Clear existing options
    weekSelect.innerHTML = '<option value="all">Semua Minggu</option>';

    // Calculate weeks from program
    const program = saved.program;
    const startDate = new Date(saved.formData.tanggalMulai);
    const weeks = getProgramWeeks(program, startDate);

    // Add week options
    weeks.forEach((week, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = `Minggu ${index + 1} (${week.startDate} - ${week.endDate})`;
        weekSelect.appendChild(option);
    });

    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

// Close share modal
function closeShareModal() {
    const modal = document.getElementById('shareModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Get program weeks from program data
function getProgramWeeks(program, startDate) {
    const weeks = [];
    const weekMap = new Map();
    
    program.forEach(item => {
        const itemDate = new Date(item.date.split('/').reverse().join('-'));
        const weekStart = new Date(startDate);
        const daysDiff = Math.floor((itemDate - startDate) / (1000 * 60 * 60 * 24));
        const weekNumber = Math.floor(daysDiff / 7);
        
        if (!weekMap.has(weekNumber)) {
            const weekStartDate = new Date(startDate);
            weekStartDate.setDate(startDate.getDate() + weekNumber * 7);
            const weekEndDate = new Date(weekStartDate);
            weekEndDate.setDate(weekStartDate.getDate() + 6);
            
            weekMap.set(weekNumber, {
                weekNumber,
                startDate: weekStartDate.toLocaleDateString('id-ID'),
                endDate: weekEndDate.toLocaleDateString('id-ID'),
                sessions: []
            });
        }
        
        weekMap.get(weekNumber).sessions.push(item);
    });
    
    return Array.from(weekMap.values()).sort((a, b) => a.weekNumber - b.weekNumber);
}

// Filter program by week
function filterProgramByWeek(program, startDate, weekIndex) {
    if (weekIndex === 'all') return program;
    
    const weeks = getProgramWeeks(program, startDate);
    if (weekIndex >= 0 && weekIndex < weeks.length) {
        return weeks[weekIndex].sessions;
    }
    return program;
}

// Generate share image
async function generateShareImage() {
    const saved = loadProgramFromStorage();
    if (!saved || !saved.program || !saved.formData) {
        alert('Tidak ada program untuk di-share. Silakan buat program terlebih dahulu.');
        return;
    }

    const weekSelect = document.getElementById('weekSelect');
    const selectedWeek = weekSelect.value;
    
    const program = filterProgramByWeek(saved.program, new Date(saved.formData.tanggalMulai), selectedWeek);
    
    await renderImageFromProgram(program, selectedWeek);
    closeShareModal();
}

async function renderImageFromProgram(program = null, weekInfo = null) {
    const saved = loadProgramFromStorage();
    if (!saved || !saved.program || !saved.formData) {
      alert('Tidak ada program untuk diekspor. Silakan buat program terlebih dahulu.');
      return;
    }
  
    const programToRender = program || saved.program;
  
    // Buat canvas 16:9
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
  
    // Background putih
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  
    // Judul
    ctx.fillStyle = '#111';
    ctx.font = 'bold 48px sans-serif';
    let title = 'Program Latihan Lari';
    if (weekInfo && weekInfo !== 'all') {
        const weeks = getProgramWeeks(saved.program, new Date(saved.formData.tanggalMulai));
        if (weeks[weekInfo]) {
            title = `Program Latihan Lari - Minggu ${parseInt(weekInfo) + 1}`;
        }
    }
    ctx.fillText(title, 60, 80);
  
    // Render setiap item
    const cellW = 540, cellH = 80;
    let x = 60, y = 140;
    programToRender.forEach((item, i) => {
      const date = item.date;
      const workout = item.workout?.trim() || '—';
  
      ctx.fillStyle = '#f9f9f9';
      ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeStyle = '#ccc';
      ctx.strokeRect(x, y, cellW, cellH);
  
      ctx.fillStyle = '#333';
      ctx.font = '16px sans-serif';
      ctx.fillText(date, x + 10, y + 30);
      ctx.fillText(workout, x + 10, y + 60);
  
      y += cellH + 20;
      if (y + cellH > canvas.height - 160) {
        y = 140;
        x += cellW + 40;
      }
    });
  
    // Tambahkan logo kanan bawah
    try {
      const logo = new Image();
      logo.crossOrigin = 'anonymous';
      logo.src = 'ruanglari.png';
      await new Promise((res, rej) => {
        logo.onload = res;
        logo.onerror = rej;
      });
      const logoW = 120, logoH = 120;
      ctx.drawImage(logo, canvas.width - logoW - 24, canvas.height - logoH - 24, logoW, logoH);
    } catch (e) {
      console.warn('Logo gagal dimuat:', e);
    }
  
    // Unduh gambar
    const link = document.createElement('a');
    const filename = weekInfo && weekInfo !== 'all' ? 
        `program-lari-minggu-${parseInt(weekInfo) + 1}-ruanglari.png` : 
        'program-lari-ruanglari.png';
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }
  


// ====== Export Calendar as Image (16:9) and PDF ======
async function exportCalendarImage() {
    const container = document.getElementById('calendarContainer');
    const tambahBtn = document.querySelector('button[onclick="openAddActivityModal()"]');
    if (!container) {
        alert('Kalender belum tersedia');
        return;
    }

    // Sembunyikan tombol sementara
    if (tambahBtn) tambahBtn.style.display = 'none';

    // Tunggu font termuat
    await document.fonts.ready;

    try {
        // Preload logo image
        const logoUrl = 'ruanglari.png'; // Update to relative path served by the server
        const logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
            logoImg.onload = resolve;
            logoImg.onerror = () => reject(new Error('Gagal memuat logo'));
            logoImg.src = logoUrl;
        });

        // Simpan gaya asli container
        const originalStyle = container.getAttribute('style') || '';
        const originalWidth = container.style.width;
        const originalHeight = container.style.height;

        // Tetapkan ukuran tetap untuk rendering
        container.style.width = '1000px'; // Ukuran minimum yang cukup untuk konten
        container.style.height = 'auto';
        container.style.position = 'absolute';
        container.style.visibility = 'hidden'; // Sembunyikan dari tampilan pengguna
        document.body.appendChild(container); // Pindahkan ke body untuk kontrol ukuran

        // Tunggu perubahan gaya diterapkan
        await new Promise(resolve => setTimeout(resolve, 0));

        // Render ke canvas dengan skala tinggi
        const canvas = await html2canvas(container, {
            backgroundColor: '#ffffff',
            scale: window.devicePixelRatio || 2,
            useCORS: true,
            allowTaint: false,
            width: 1000, // Tetapkan lebar tetap
            height: container.scrollHeight // Sesuaikan tinggi berdasarkan konten
        });

        // Kembalikan container ke posisi asli
        container.setAttribute('style', originalStyle);
        if (originalWidth) container.style.width = originalWidth;
        if (originalHeight) container.style.height = originalHeight;
        if (container.parentNode === document.body) {
            document.body.removeChild(container);
            container.parentNode.appendChild(container); // Kembalikan ke posisi asli
        }

        // Buat kanvas 16:9
        const targetW = 1920;
        const targetH = 1080;
        const out = document.createElement('canvas');
        out.width = targetW;
        out.height = targetH;
        const octx = out.getContext('2d');
        octx.fillStyle = '#ffffff';
        octx.fillRect(0, 0, targetW, targetH);

        // Hitung rasio dan posisi
        const ratio = Math.min(targetW / canvas.width, targetH / canvas.height);
        const drawW = canvas.width * ratio;
        const drawH = canvas.height * ratio;
        const dx = (targetW - drawW) / 2;
        const dy = (targetH - drawH) / 2;
        octx.drawImage(canvas, dx, dy, drawW, drawH);

        // Tambahkan logo kanan bawah setelah konten utama
        const logoW = 150;
        const logoH = 34;
        octx.drawImage(logoImg, targetW - logoW - 24, targetH - logoH - 24, logoW, logoH);

        // Buat data URL untuk unduhan
        const dataUrl = out.toDataURL('image/png');

        // Tampilkan kembali tombol
        if (tambahBtn) tambahBtn.style.display = '';

        // Unduh gambar
        const link = document.createElement('a');
        link.download = 'kalender-program-ruanglari.png';
        link.href = dataUrl;
        link.click();
    } catch (e) {
        alert('Gagal mengekspor gambar karena pembatasan browser atau kesalahan logo. Pastikan logo tersedia melalui server web.');
        console.error('Error saat mengekspor:', e);
        if (tambahBtn) tambahBtn.style.display = '';
    }
}
  

async function exportCalendarPDF() {
    const container = document.getElementById('calendarContainer');
    if (!container) return alert('Kalender belum tersedia');
    const canvas = await html2canvas(container, { backgroundColor: '#ffffff', scale: 2, useCORS: true, allowTaint: false });
    const imgData = canvas.toDataURL('image/png');
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const ratio = Math.min(pageW / canvas.width, pageH / canvas.height);
    const w = canvas.width * ratio;
    const h = canvas.height * ratio;
    const x = (pageW - w) / 2;
    const y = (pageH - h) / 2;
    pdf.addImage(imgData, 'PNG', x, y, w, h);

    // Logo kanan bawah
    try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = 'ruanglari_green.png';
        await new Promise(res => { img.onload = res; img.onerror = res; });
        const logoW = 80, logoH = 80;
        pdf.addImage(img, 'PNG', pageW - logoW - 24, pageH - logoH - 24, logoW, logoH);
    } catch (e) {
        // Abaikan jika gagal memuat logo karena CORS
    }

    pdf.save('kalender-program-ruanglari.pdf');
}

// ====== Blog fetch/render ======
async function loadLatestBlogs() {
    const container = document.getElementById('blogCards');
    if (!container) return;
    container.innerHTML = `
        <div class="col-span-3 text-center text-gray-500">Memuat artikel...</div>
    `;
    try {
        const res = await fetch('https://ruanglari.com/wp-json/wp/v2/posts?per_page=3&_embed');
        const posts = await res.json();
        container.innerHTML = '';
        posts.forEach(post => {
            const link = post.link;
            const title = post.title?.rendered || 'Tanpa judul';
            const media = post._embedded?.['wp:featuredmedia']?.[0];
            const img = media?.source_url || 'ruanglari.png';
            const card = document.createElement('a');
            card.href = link;
            card.target = '_blank';
            card.rel = 'noopener';
            card.className = 'group block bg-white border rounded-lg overflow-hidden shadow hover:shadow-md transition-shadow';
            card.innerHTML = `
                <div class="overflow-hidden">
                    <img src="${img}" alt="${title.replace(/<[^>]*>/g,'')}" class="w-full h-40 object-cover transform transition-transform duration-300 group-hover:scale-105" />
                </div>
                <div class="p-3">
                    <div class="font-semibold line-clamp-2">${title}</div>
                </div>
            `;
            container.appendChild(card);
        });
    } catch (e) {
        container.innerHTML = '<div class="col-span-3 text-center text-red-500">Gagal memuat artikel.</div>';
    }
}

// ====== Coach Program Functions ======

// Global variables for coach program
let workoutPool = [];
let selectedWorkoutProgram = null;

// Open Coach Modal
function openCoachModal() {
    const modal = document.getElementById('coachModal');
    if (!modal) return;
    
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('workoutDate').value = today;
    
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

// Close Coach Modal
function closeCoachModal() {
    const modal = document.getElementById('coachModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    
    // Clear form
    document.getElementById('workoutName').value = '';
    document.getElementById('workoutType').value = 'recovery';
    document.getElementById('workoutDistance').value = '';
    document.getElementById('workoutPace').value = '';
    document.getElementById('workoutRecovery').value = '';
    document.getElementById('workoutDate').value = '';
}

// Open Workout Pool Modal
function openWorkoutPoolModal() {
    const modal = document.getElementById('workoutPoolModal');
    if (!modal) return;
    
    loadWorkoutPool();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

// Close Workout Pool Modal
function closeWorkoutPoolModal() {
    const modal = document.getElementById('workoutPoolModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Close Start Program Modal
function closeStartProgramModal() {
    const modal = document.getElementById('startProgramModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Add workout to pool
function addToWorkoutPool() {
    const workout = getWorkoutFromForm();
    if (!workout) return;
    
    workoutPool.push(workout);
    saveWorkoutPool();
    
    alert('Workout berhasil ditambahkan ke pool!');
    closeCoachModal();
}

// Add workout directly to calendar
function addToCalendar() {
    const workout = getWorkoutFromForm();
    if (!workout) return;
    
    // Add to manual activities
    const saved = loadProgramFromStorage() || {};
    const manual = saved.manual || [];
    manual.push({
        date: workout.date,
        text: workout.workout
    });
    saved.manual = manual;
    saveProgramToStorage(saved);
    
    // Refresh calendar
    const program = saved.program || [];
    const startDate = saved.formData ? new Date(saved.formData.tanggalMulai) : new Date();
    renderCalendar(program, startDate);
    
    alert('Workout berhasil ditambahkan ke kalender!');
    closeCoachModal();
}

// Get workout data from form
function getWorkoutFromForm() {
    const name = document.getElementById('workoutName').value.trim();
    const type = document.getElementById('workoutType').value;
    const distance = document.getElementById('workoutDistance').value;
    const pace = document.getElementById('workoutPace').value.trim();
    const recovery = document.getElementById('workoutRecovery').value.trim();
    const date = document.getElementById('workoutDate').value;
    
    // Validation
    if (!name || !distance || !pace || !date) {
        alert('Harap isi semua field yang wajib diisi!');
        return null;
    }
    
    const typeIcons = {
        recovery: '🧘',
        easy: '🏃',
        tempo: '🔥',
        interval: '⚡',
        long: '🏃‍♂️'
    };
    
    const typeNames = {
        recovery: 'Recovery Run',
        easy: 'Easy Run',
        tempo: 'Tempo Run',
        interval: 'Interval',
        long: 'Long Run'
    };
    
    let workoutText = `${typeIcons[type]} ${name}: ${distance} km @ ${pace} min/km`;
    if (recovery) {
        workoutText += ` (Recovery: ${recovery})`;
    }
    
    return {
        name,
        type,
        distance: parseFloat(distance),
        pace,
        recovery,
        date,
        workout: workoutText,
        category: getWorkoutCategory(distance)
    };
}

// Get workout category based on distance
function getWorkoutCategory(distance) {
    const dist = parseFloat(distance);
    if (dist <= 5) return '5K';
    if (dist <= 10) return '10K';
    if (dist <= 21.1) return 'HM';
    return 'FM';
}

// Load workout pool
function loadWorkoutPool() {
    const saved = loadWorkoutPoolFromStorage();
    const container = document.getElementById('workoutPoolGrid');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (saved.length === 0) {
        container.innerHTML = '<div class="col-span-full text-center text-gray-500 py-8">Belum ada workout di pool. Buat workout baru di Coach Program!</div>';
        return;
    }
    
    saved.forEach((workout, index) => {
        const card = createWorkoutCard(workout, index);
        container.appendChild(card);
    });
    
    // Add filter functionality
    setupWorkoutPoolFilters();
}

// Create workout card
function createWorkoutCard(workout, index) {
    const card = document.createElement('div');
    card.className = `workout-card bg-white border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer ${getWorkoutTypeColor(workout.type)}`;
    card.setAttribute('data-category', workout.category);
    card.setAttribute('draggable', 'true');
    card.setAttribute('ondragstart', 'drag(event)');
    card.setAttribute('data-workout-index', index);
    
    card.innerHTML = `
        <div class="flex items-start justify-between mb-2">
            <h4 class="font-semibold text-sm">${workout.name}</h4>
            <span class="text-xs bg-gray-100 px-2 py-1 rounded">${workout.category}</span>
        </div>
        <div class="text-xs text-gray-600 space-y-1">
            <div>📏 ${workout.distance} km</div>
            <div>⏱️ ${workout.pace} min/km</div>
            ${workout.recovery ? `<div>🔄 ${workout.recovery}</div>` : ''}
        </div>
        <div class="mt-3 flex gap-2">
            <button class="flex-1 bg-blue-500 text-white text-xs py-1 px-2 rounded hover:bg-blue-600" onclick="selectWorkoutProgram(${index})">
                Pilih Program Ini
            </button>
            <button class="bg-red-500 text-white text-xs py-1 px-2 rounded hover:bg-red-600" onclick="removeWorkoutFromPool(${index})">
                Hapus
            </button>
        </div>
    `;
    
    return card;
}

// Get workout type color
function getWorkoutTypeColor(type) {
    const colors = {
        recovery: 'border-blue-200 bg-blue-50',
        easy: 'border-green-200 bg-green-50',
        tempo: 'border-orange-200 bg-orange-50',
        interval: 'border-red-200 bg-red-50',
        long: 'border-purple-200 bg-purple-50'
    };
    return colors[type] || 'border-gray-200 bg-gray-50';
}

// Setup workout pool filters
function setupWorkoutPoolFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active state
            filterBtns.forEach(b => b.classList.remove('active', 'bg-blue-500', 'text-white'));
            filterBtns.forEach(b => b.classList.add('bg-gray-200', 'text-gray-700'));
            btn.classList.add('active', 'bg-blue-500', 'text-white');
            btn.classList.remove('bg-gray-200', 'text-gray-700');
            
            // Filter cards
            const category = btn.getAttribute('data-category');
            const cards = document.querySelectorAll('.workout-card');
            cards.forEach(card => {
                if (category === 'all' || card.getAttribute('data-category') === category) {
                    card.style.display = 'block';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
}

// Select workout program
function selectWorkoutProgram(index) {
    const saved = loadWorkoutPoolFromStorage();
    if (index >= 0 && index < saved.length) {
        selectedWorkoutProgram = saved[index];
        
        // Open start program modal
        const modal = document.getElementById('startProgramModal');
        if (modal) {
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('programStartDate').value = today;
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }
    }
}

// Start selected program
function startSelectedProgram() {
    if (!selectedWorkoutProgram) {
        alert('Tidak ada program yang dipilih!');
        return;
    }
    
    const startDate = document.getElementById('programStartDate').value;
    if (!startDate) {
        alert('Harap pilih tanggal mulai program!');
        return;
    }
    
    // Add to manual activities
    const saved = loadProgramFromStorage() || {};
    const manual = saved.manual || [];
    manual.push({
        date: startDate,
        text: selectedWorkoutProgram.workout
    });
    saved.manual = manual;
    saveProgramToStorage(saved);
    
    // Refresh calendar
    const program = saved.program || [];
    const programStartDate = saved.formData ? new Date(saved.formData.tanggalMulai) : new Date();
    renderCalendar(program, programStartDate);
    
    alert('Program berhasil dimulai!');
    closeStartProgramModal();
    closeWorkoutPoolModal();
}

// Remove workout from pool
function removeWorkoutFromPool(index) {
    if (confirm('Yakin ingin menghapus workout ini dari pool?')) {
        const saved = loadWorkoutPoolFromStorage();
        saved.splice(index, 1);
        saveWorkoutPoolToStorage(saved);
        loadWorkoutPool();
    }
}

// Drag and Drop Functions
function allowDrop(ev) {
    ev.preventDefault();
}

function drag(ev) {
    ev.dataTransfer.setData("text", ev.target.getAttribute('data-workout-index'));
}

function drop(ev) {
    ev.preventDefault();
    const workoutIndex = ev.dataTransfer.getData("text");
    const saved = loadWorkoutPoolFromStorage();
    
    if (workoutIndex && saved[workoutIndex]) {
        const workout = saved[workoutIndex];
        const targetDate = ev.target.getAttribute('data-date');
        
        if (targetDate) {
            // Add to manual activities
            const programData = loadProgramFromStorage() || {};
            const manual = programData.manual || [];
            manual.push({
                date: targetDate,
                text: workout.workout
            });
            programData.manual = manual;
            saveProgramToStorage(programData);
            
            // Refresh calendar
            const program = programData.program || [];
            const startDate = programData.formData ? new Date(programData.formData.tanggalMulai) : new Date();
            renderCalendar(program, startDate);
            
            alert(`Workout "${workout.name}" berhasil ditambahkan ke ${targetDate}!`);
        }
    }
}

// Storage functions for workout pool
function saveWorkoutPool() {
    saveWorkoutPoolToStorage(workoutPool);
}

function loadWorkoutPoolFromStorage() {
    try {
        const saved = localStorage.getItem('workoutPool');
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        return [];
    }
}

function saveWorkoutPoolToStorage(pool) {
    try {
        localStorage.setItem('workoutPool', JSON.stringify(pool));
    } catch (e) {
        console.error('Gagal menyimpan workout pool:', e);
    }
}

// Initialize workout pool on page load
document.addEventListener('DOMContentLoaded', () => {
    workoutPool = loadWorkoutPoolFromStorage();
});