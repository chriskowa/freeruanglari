document.addEventListener('DOMContentLoaded', () => {
    //renderCalendar(); // tanpa program, pakai default
    slider();
    
  });
  document.addEventListener('keydown', function(e) {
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
  };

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

    // Auto-reset existing program before creating new one
    autoResetOnNewProgram();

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
    
    // Update button to Edit Program
    updateProgramButton(true);

    // Hide sidebar on mobile after program generation
    if (window.innerWidth < 768) {
        closeMobileMenu();
    }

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

        // Hitung hari tidak dicentang minggu ini
        const allDays = ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
        const uncheckedDays = allDays.filter(d => !selectedDays.includes(d));

        // Generate workouts untuk hari yang DICENTANG (wajib ada workout)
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

            // Generate workout untuk hari yang dicentang
            if (day === longRunDay) {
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

        // Tambahkan Rest Day untuk hari yang TIDAK dicentang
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
        
        // Convert date string to Date object and format with day name
        const dateStr = session.date;
        const [day, month, year] = dateStr.split('/');
        const dateObj = new Date(year, month - 1, day);
        
        // Get day name in Indonesian
        const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const dayName = dayNames[dateObj.getDay()];
        
        // Format: "Senin, 02/10/2025"
        const formattedDate = `${dayName}, ${dateStr}`;
        
        row.innerHTML = `
            <td class="border border-gray-300 p-2">${session.number}</td>
            <td class="border border-gray-300 p-2">${formattedDate}</td>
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
    
    // Debug logging for troubleshooting
    ////console.log('Program data for calendar:', program);
    ////console.log('Date to workouts mapping:', Array.from(dateToWorkouts.entries()));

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
        // Use consistent date format DD/MM/YYYY
        const day = d.getDate().toString().padStart(2, '0');
        const month = (d.getMonth() + 1).toString().padStart(2, '0');
        const year = d.getFullYear();
        const label = `${day}/${month}/${year}`;
        const dayName = daysNames[d.getDay() === 0 ? 6 : d.getDay() - 1];

        const cell = document.createElement('div');
        cell.className = `
            border border-gray-200 rounded-lg p-1 sm:p-2 
            min-h-[60px] sm:min-h-[80px] md:min-h-[96px] 
            bg-white shadow-sm
            transition-all duration-200 ease-in-out
            hover:shadow-md hover:bg-red-50/50 hover:border-red-200
            active:scale-95 sm:hover:scale-[1.02]
            cursor-pointer touch-manipulation
            flex flex-col
            `;
        cell.setAttribute('data-date', label);
        cell.setAttribute('ondragover', 'allowDrop(event)');
        cell.setAttribute('ondrop', 'drop(event)');


        const title = document.createElement('div');
        title.className = 'text-xs sm:text-sm font-semibold text-gray-700 flex flex-col sm:flex-row sm:items-center sm:justify-between mb-1 flex-shrink-0';
        title.innerHTML = `
            <span class="text-[10px] sm:text-xs text-center sm:text-left order-1 sm:order-1">${dayName}</span>
            <span class="text-lg sm:text-base font-bold text-center sm:text-right order-2 sm:order-2 leading-none">${d.getDate()}</span>
        `;
        cell.appendChild(title);

        const itemsContainer = document.createElement('div');
        itemsContainer.className = 'flex-1 overflow-hidden space-y-1 cell-content';
        
        const programItems = dateToWorkouts.get(label) || [];
        const manualItems = getManualActivitiesForDate(d);
        const items = programItems.concat(manualItems);
        
        // Debug logging for specific dates with issues
        /*if (programItems.length > 0 || manualItems.length > 0) {
            //console.log(`Date ${label}: Program items:`, programItems, 'Manual items:', manualItems);
        }*/
        
        items.forEach((text, index) => {
            if (index > 2) return; // Limit items on mobile
            
            const tag = document.createElement('div');
            let color = 'bg-yellow-50 text-yellow-800 border-yellow-200';
            if (text.includes('Rest Day') || text === 'Rest') color = 'bg-gray-50 text-gray-700 border-gray-200';
            if (text.includes('Strength')) color = 'bg-blue-50 text-blue-800 border-blue-200';
            if (text.includes('Race')) color = 'bg-red-50 text-red-800 border-red-200';
            if (text.includes('🏃')) color = 'bg-green-50 text-green-800 border-green-200';
            if (text.includes('⚡')) color = 'bg-red-50 text-red-800 border-red-200';
            if (text.includes('🔥')) color = 'bg-orange-50 text-orange-800 border-orange-200';
            if (text.includes('🧘')) color = 'bg-blue-50 text-blue-800 border-blue-200';
            
            tag.className = `text-[10px] sm:text-xs border rounded px-1 sm:px-2 py-0.5 sm:py-1 ${color} 
                           truncate leading-tight cursor-pointer hover:shadow-sm transition-shadow workout-item`;
            tag.textContent = text;
            tag.title = text; // Show full text on hover
            tag.onclick = (e) => {
                e.stopPropagation();
                openDetailModal(d, text);
            };
            itemsContainer.appendChild(tag);
        });
        
        // Show "more" indicator if there are more items
        if (items.length > 3) {
            const moreTag = document.createElement('div');
            moreTag.className = 'text-[10px] text-gray-500 text-center py-0.5';
            moreTag.textContent = `+${items.length - 3} lagi`;
            itemsContainer.appendChild(moreTag);
        }
        
        cell.appendChild(itemsContainer);

        cell.onclick = (e) => {
            // Check if click is on cell itself, title, or empty content area (not on workout items)
            if (e.target === cell || 
                e.target === title || 
                e.target === itemsContainer ||
                e.target.closest('.cell-title') || 
                e.target.closest('.cell-content')) {
                // Don't open modal if clicking on workout items
                if (!e.target.closest('.workout-item')) {
                openAddActivityModal(d);
                }
            }
        };
        
        // Add class to title for easier targeting
        title.classList.add('cell-title');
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
    //console.log('Prev month - rendering with program:', program.length, 'sessions');
    renderCalendar(program, startDate);
}
function calendarNextMonth() {
    if (!calendarAnchor) return;
    calendarAnchor.setMonth(calendarAnchor.getMonth() + 1);
    const saved = loadProgramFromStorage();
    const startDate = saved?.formData?.tanggalMulai ? new Date(saved.formData.tanggalMulai) : new Date();
    const program = saved?.program || [];
    //console.log('Next month - rendering with program:', program.length, 'sessions');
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
    
    // Convert ISO date to Indonesian format for consistency
    const dateObj = new Date(dateStr);
    const day = dateObj.getDate().toString().padStart(2, '0');
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const year = dateObj.getFullYear();
    const formattedDate = `${day}/${month}/${year}`;
    
    manual.push({ date: formattedDate, text: desc });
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
    
    // Create consistent date format DD/MM/YYYY
    const day = dateObj.getDate().toString().padStart(2, '0');
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const year = dateObj.getFullYear();
    const targetDate = `${day}/${month}/${year}`;
    
    const iso = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()).toISOString().slice(0,10);
    
    const activities = saved.manual
        .filter(m => {
            if (m.date.includes('-')) {
                return m.date === iso;
            } else if (m.date.includes('/')) {
                return m.date === targetDate;
            }
            return false;
        })
        .map(m => m.text);
    
    // Debug logging for troubleshooting
    if (activities.length > 0) {
        //console.log(`Found ${activities.length} activities for ${targetDate}:`, activities);
    }
    
    return activities;
}

// Modal detail aktivitas
// Global variable to store current detail modal data
let currentDetailData = null;

function openDetailModal(dateObj, text) {
    const modal = document.getElementById('detailModal');
    if (!modal) return;
    
    // Store current detail data for edit functionality
    currentDetailData = {
        date: dateObj,
        text: text
    };
    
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
    currentDetailData = null;
}

// Edit workout from detail modal
function editWorkoutFromDetail() {
    if (!currentDetailData) return;
    
    // Close detail modal
    closeDetailModal();
    
    // Open activity modal with pre-filled data
    const modal = document.getElementById('activityModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        
        // Pre-fill the form with current data
        const dateInput = document.getElementById('activityDate');
        const typeSelect = document.getElementById('activityType');
        const descTextarea = document.getElementById('activityDesc');
        
        if (dateInput) {
            dateInput.value = currentDetailData.date.toISOString().split('T')[0];
        }
        
        if (descTextarea) {
            descTextarea.value = currentDetailData.text;
        }
        
        // Try to determine type from text
        if (typeSelect) {
            const text = currentDetailData.text.toLowerCase();
            if (text.includes('rest')) {
                typeSelect.value = 'Rest';
            } else if (text.includes('strength')) {
                typeSelect.value = 'Strength';
            } else if (text.includes('race')) {
                typeSelect.value = 'Race';
            } else {
                typeSelect.value = 'Run';
            }
        }
    }
}

// Add activity from detail modal
function addActivityFromDetail() {
    if (!currentDetailData) return;
    
    // Close detail modal
    closeDetailModal();
    
    // Open activity modal with pre-filled date
    const modal = document.getElementById('activityModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        
        // Pre-fill the date
        const dateInput = document.getElementById('activityDate');
        if (dateInput) {
            dateInput.value = currentDetailData.date.toISOString().split('T')[0];
        }
        
        // Clear other fields for new activity
        const typeSelect = document.getElementById('activityType');
        const descTextarea = document.getElementById('activityDesc');
        
        if (typeSelect) typeSelect.value = 'Run';
        if (descTextarea) descTextarea.value = '';
    }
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
    
    // Update button back to Buat Program
    updateProgramButton(false);
}

// Enhanced memory management functions
function clearAllStorage() {
    try {
        localStorage.removeItem('runningProgram');
        localStorage.removeItem('workoutPool');
        localStorage.removeItem('manualActivities');
        console.log('All storage cleared successfully');
        return true;
    } catch (error) {
        console.error('Error clearing storage:', error);
        return false;
    }
}

function getStorageSize() {
    try {
        let totalSize = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                totalSize += localStorage[key].length;
            }
        }
        return totalSize;
    } catch (error) {
        console.error('Error calculating storage size:', error);
        return 0;
    }
}

function checkStorageLimit() {
    const currentSize = getStorageSize();
    const maxSize = 5 * 1024 * 1024; // 5MB limit
    
    if (currentSize > maxSize) {
        console.warn('Storage approaching limit, clearing old data...');
        clearAllStorage();
        return true;
    }
    return false;
}

function autoResetOnNewProgram() {
    // Clear existing program when starting a new one
    const existingProgram = loadProgramFromStorage();
    if (existingProgram && existingProgram.program) {
        console.log('Clearing existing program for new one...');
        clearAllStorage();
        
        // Show notification to user
        showStorageNotification('Program lama telah dihapus untuk membuat ruang program baru', 'info');
    }
}

function showStorageNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm ${
        type === 'info' ? 'bg-blue-500 text-white' : 
        type === 'warning' ? 'bg-yellow-500 text-black' : 
        type === 'error' ? 'bg-red-500 text-white' : 
        'bg-gray-500 text-white'
    }`;
    notification.innerHTML = `
        <div class="flex items-center justify-between">
            <span class="text-sm">${message}</span>
            <button onclick="this.parentElement.parentElement.remove()" class="ml-2 text-white hover:text-gray-200">×</button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 3000);
}

// ====== Storage ======
function saveProgramToStorage(payload) {
    try {
        // Check storage limit before saving
        checkStorageLimit();
        
        const existing = loadProgramFromStorage() || {};
        const merged = { ...payload, manual: existing.manual || [] };
        localStorage.setItem('runningProgram', JSON.stringify(merged));
        
        // Log storage usage
        const currentSize = getStorageSize();
        console.log(`Storage usage: ${(currentSize / 1024).toFixed(2)} KB`);
    } catch (e) {
        console.error('Error saving to storage:', e);
    }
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
        updateProgramButton(true);
    }else{
        renderCalendar();
        updateProgramButton(false);
    }

    // Load blog posts
    loadLatestBlogs();
});

// Update program button text based on program existence
function updateProgramButton(hasProgram) {
    const btn = document.getElementById('programBtn');
    if (btn) {
        if (hasProgram) {
            btn.textContent = '✏️ Edit Program';
            btn.title = 'Edit program yang sudah ada';
        } else {
            btn.textContent = 'Buat Program';
            btn.title = 'Buat program baru';
        }
    }
}

// ====== Paces ======
function calculatePaces(pbDistance, pbTime) {
    const timeParts = pbTime.split(':').map(Number);
    
    // Handle different time formats
    let totalSeconds;
    if (timeParts.length === 2) {
        // Format MM:SS (e.g., "30:00" for 30 minutes)
        totalSeconds = timeParts[0] * 60 + timeParts[1];
    } else if (timeParts.length === 3) {
        // Format HH:MM:SS (e.g., "1:30:00" for 1 hour 30 minutes)
        totalSeconds = timeParts[0] * 3600 + timeParts[1] * 60 + timeParts[2];
    } else {
        // Fallback: assume it's minutes only
        totalSeconds = timeParts[0] * 60;
    }
    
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

// ====== Export Excel ======
function exportToExcel() {
    const table = document.getElementById('programTable');
    if (!table || table.rows.length === 0) {
        alert('Tidak ada data untuk diekspor!');
        return;
    }

    // Prepare data for Excel
    const data = [];
    
    // Add headers
    data.push(['No', 'Hari, Tanggal', 'Latihan']);
    
    // Add table rows
    for (let i = 0; i < table.rows.length; i++) {
        const row = table.rows[i];
        const rowData = [];
        for (let j = 0; j < row.cells.length; j++) {
            rowData.push(row.cells[j].textContent.trim());
        }
        data.push(rowData);
    }

    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(data);
    
    // Set column widths
    ws['!cols'] = [
        { wch: 5 },   // No
        { wch: 20 },  // Hari, Tanggal
        { wch: 50 }   // Latihan
    ];
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Jadwal Latihan Lari');
    
    // Generate filename with current date
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    const filename = `Jadwal_Latihan_Lari_${dateStr}.xlsx`;
    
    // Save file
    XLSX.writeFile(wb, filename);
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
    const weekCheckboxes = document.getElementById('weekCheckboxes');
    const weekAll = document.getElementById('weekAll');
    
    if (!modal || !weekCheckboxes || !weekAll) return;

    // Clear existing checkboxes
    weekCheckboxes.innerHTML = '';

    // Calculate weeks from program
    const program = saved.program;
    const startDate = new Date(saved.formData.tanggalMulai);
    const weeks = getProgramWeeks(program, startDate);

    // Add week checkboxes
    weeks.forEach((week, index) => {
        const label = document.createElement('label');
        label.className = 'flex items-center space-x-2 cursor-pointer';
        label.innerHTML = `
            <input type="checkbox" class="week-checkbox rounded" value="${index}">
            <span class="text-sm">Minggu ${index + 1} (${week.startDate} - ${week.endDate})</span>
        `;
        weekCheckboxes.appendChild(label);
    });
    
    // Handle "Semua Minggu" checkbox
    weekAll.onchange = function() {
        const weekCheckboxList = document.querySelectorAll('.week-checkbox');
        weekCheckboxList.forEach(cb => {
            cb.checked = this.checked;
            cb.disabled = this.checked;
        });
    };
    
    // Handle individual week checkboxes
    document.querySelectorAll('.week-checkbox').forEach(cb => {
        cb.onchange = function() {
            const allChecked = Array.from(document.querySelectorAll('.week-checkbox')).every(c => c.checked);
            const noneChecked = Array.from(document.querySelectorAll('.week-checkbox')).every(c => !c.checked);
            
            if (allChecked) {
                weekAll.checked = true;
                weekAll.indeterminate = false;
            } else if (noneChecked) {
                weekAll.checked = false;
                weekAll.indeterminate = false;
            } else {
                weekAll.checked = false;
                weekAll.indeterminate = true;
            }
        };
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

    const weekAll = document.getElementById('weekAll');
    const weekCheckboxes = document.querySelectorAll('.week-checkbox:checked');
    
    if (weekAll.checked) {
        // Generate image for all weeks
        await renderImageFromProgram(saved.program, 'all');
    } else if (weekCheckboxes.length > 0) {
        // Generate separate images for each selected week
        for (const checkbox of weekCheckboxes) {
            const weekIndex = checkbox.value;
            const program = filterProgramByWeek(saved.program, new Date(saved.formData.tanggalMulai), weekIndex);
            await renderImageFromProgram(program, weekIndex);
            
            // Add small delay between downloads
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    } else {
        alert('Silakan pilih minimal satu minggu untuk di-share.');
        return;
    }
    
    closeShareModal();
}
/*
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
  */


async function renderImageFromProgram(program = null, weekInfo = null) {
    const saved = loadProgramFromStorage();
    if (!saved || !saved.program || !saved.formData) {
        alert('Tidak ada program untuk diekspor. Silakan buat program terlebih dahulu.');
        return;
    }

    const programToRender = program || saved.program;

    // --- SETUP KANVAS & FONT ---
    const canvas = document.createElement('canvas');
    // 9:16 aspect ratio for mobile
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    
    // Tunggu font kustom dimuat untuk memastikan tidak fallback ke font default
    await document.fonts.load('bold 64px Poppins');
    await document.fonts.load('500 24px Poppins');
    await document.fonts.load('18px Poppins');

    // --- PALETTE WARNA ---
    const colors = {
        background: '#F8F9FA', // Latar belakang sedikit abu-abu
        header: '#000',     // Biru untuk header
        textLight: '#FFFFFF',
        textDark: '#212529',   // Hitam pekat untuk teks
        textMuted: '#6C757D',  // Abu-abu untuk detail
        cell: '#FFFFFF',
        cellBorder: '#E9ECEF',
    };

    // --- GAMBAR LATAR BELAKANG ---
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // --- GAMBAR HEADER ---
    ctx.fillStyle = colors.header;
    ctx.fillRect(0, 0, canvas.width, 200); // Buat bar header setinggi 200px

    // Tambahkan logo di header (posisi mobile-friendly)
    try {
        const logo = new Image();
        logo.crossOrigin = 'anonymous';
        logo.src = 'ruanglari.png';
        await new Promise(res => logo.onload = res);
        ctx.drawImage(logo, canvas.width - 300, 50, 280, 65);
    } catch (e) {
        console.warn('Logo gagal dimuat:', e);
    }

    // Judul di header
    ctx.fillStyle = colors.textLight;
    ctx.font = 'bold 48px Poppins';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Program Latihan Lari', 40, 80);
    
    if (weekInfo && weekInfo !== 'all') {
        ctx.font = '500 24px Poppins';
        ctx.fillText(`Minggu ${parseInt(weekInfo) + 1}`, 40, 140);
    }


    // --- SETUP LAYOUT GRID UNTUK PROGRAM (Mobile Single Column) ---
    const margin = { top: 240, right: 40, bottom: 100, left: 40 };
    const canvasWidth = canvas.width - margin.left - margin.right;
    const cols = 1; // Single column for mobile
    const cellW = canvasWidth; // Full width
    const cellH = 120; // Taller cells for mobile
    const yGap = 20; // Smaller gap for mobile

    let x = margin.left;
    let y = margin.top;
    let colIndex = 0;

    // --- RENDER SETIAP ITEM DENGAN DESAIN BARU ---
    programToRender.forEach((item, i) => {
        const date = item.date;
        const workout = item.workout?.trim() || 'Istirahat';
        
        // Fungsi untuk menggambar kotak dengan sudut membulat
        const drawRoundedRect = (x, y, w, h, radius) => {
            ctx.beginPath();
            ctx.moveTo(x + radius, y);
            ctx.lineTo(x + w - radius, y);
            ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
            ctx.lineTo(x + w, y + h - radius);
            ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
            ctx.lineTo(x + radius, y + h);
            ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
            ctx.lineTo(x, y + radius);
            ctx.quadraticCurveTo(x, y, x + radius, y);
            ctx.closePath();
        };

        // Styling untuk cell
        ctx.save(); // Simpan state canvas sebelum shadow
        ctx.shadowColor = 'rgba(0, 0, 0, 0.05)';
        ctx.shadowBlur = 15;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = colors.cell;
        drawRoundedRect(x, y, cellW, cellH, 12);
        ctx.fill();
        ctx.restore(); // Kembalikan state (hapus shadow)

        ctx.strokeStyle = colors.cellBorder;
        drawRoundedRect(x, y, cellW, cellH, 12);
        ctx.stroke();

        // Teks di dalam cell dengan text wrapping
        ctx.fillStyle = colors.textMuted;
        ctx.font = '500 18px Poppins';
        ctx.fillText(date, x + 20, y + 30);

        ctx.fillStyle = colors.textDark;
        ctx.font = 'bold 20px Poppins';
        
        // Tambahkan ikon sederhana (emoji) berdasarkan jenis latihan
        const workoutText = workout.toLowerCase().includes('istirahat') ? '🧘 ' + workout : 
                            workout.toLowerCase().includes('lari') ? '🏃 ' + workout : '💪 ' + workout;
        
        // Text wrapping untuk workout text
        const maxWidth = cellW - 40; // Leave 20px margin on each side
        const words = workoutText.split(' ');
        let line = '';
        let lineHeight = 25;
        let currentY = y + 60;
        
        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;
            
            if (testWidth > maxWidth && n > 0) {
                ctx.fillText(line, x + 20, currentY);
                line = words[n] + ' ';
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, x + 20, currentY);

        // Pindah ke baris berikutnya
        y += cellH + yGap;
        
        // Jika baris saat ini melebihi batas, pindah ke kolom berikutnya
        if (y + cellH > canvas.height - margin.bottom) {
            y = margin.top;
            colIndex++;
            x = margin.left + (colIndex * (cellW + 40));
        }
    });

    // --- FOOTER ---
    ctx.fillStyle = colors.textMuted;
    ctx.font = '16px Poppins';
    ctx.textAlign = 'center';
    ctx.fillText('Dibuat dengan ruanglari.com', canvas.width / 2, canvas.height - 40);

    // Informasi program
    ctx.textAlign = 'center';
    if (weekInfo && weekInfo !== 'all') {
        ctx.fillText(`Minggu ${parseInt(weekInfo) + 1}`, canvas.width / 2, canvas.height - 20);
    } else {
        ctx.fillText(`${programToRender.length} sesi latihan`, canvas.width / 2, canvas.height - 20);
    }
    

    // --- UNDUH GAMBAR ---
    const link = document.createElement('a');
    let filename = 'program-lari-ruanglari.png';
    if (weekInfo && weekInfo !== 'all') {
        filename = `program-lari-minggu-${parseInt(weekInfo) + 1}-ruanglari.png`;
    }
    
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
let selectedPredefinedProgram = null;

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

// Load workout pool from WordPress and predefined programs
async function loadWorkoutPool() {
    const container = document.getElementById('workoutPoolGrid');
    if (!container) return;
    
    container.innerHTML = '<div class="col-span-full text-center text-gray-500 py-8">Memuat workout dari database...</div>';
    
    try {
        // Load predefined programs first
        const predefinedPrograms = getPredefinedPrograms();
        
        // Try to fetch from WordPress
        /*let wordpressWorkouts = [];
        try {
            const response = await fetch('https://ruanglari.com/wp-json/wp/v2/workout?per_page=50&_embed');
            wordpressWorkouts = await response.json();
        } catch (wpError) {
            console.warn('WordPress fetch failed, using predefined programs only:', wpError);
        }*/
        
        container.innerHTML = '';
        
        // Add predefined programs
        predefinedPrograms.forEach((program, index) => {
            const card = createPredefinedProgramCard(program, index);
            container.appendChild(card);
        });
        
        // Add WordPress workouts if available
        /*if (wordpressWorkouts.length > 0) {
            wordpressWorkouts.forEach((workout, index) => {
                const card = createWorkoutCardFromWordPress(workout, index + predefinedPrograms.length);
                container.appendChild(card);
            });
        }*/
        
        if (predefinedPrograms.length === 0) {
            container.innerHTML = '<div class="col-span-full text-center text-gray-500 py-8">Belum ada workout tersedia.</div>';
            return;
        }
        
        // Add filter functionality
        setupWorkoutPoolFilters();
        
    } catch (error) {
        console.error('Error loading workouts:', error);
        container.innerHTML = '<div class="col-span-full text-center text-red-500 py-8">Gagal memuat workout.</div>';
    }
}

// Create workout card from WordPress data
function createWorkoutCardFromWordPress(workout, index) {
    const card = document.createElement('div');
    
    // Parse JSON program from content
    let programData = null;
    let category = 'General';
    let workoutType = 'easy';
    
    try {
        // Try to parse JSON from content, excerpt, or meta
        let content = '';
        
        // Try content first
        if (workout.content?.rendered) {
            content = workout.content.rendered;
        } else if (workout.content) {
            content = workout.content;
        } else if (workout.excerpt?.rendered) {
            content = workout.excerpt.rendered;
        } else if (workout.excerpt) {
            content = workout.excerpt;
        }
        
        // Clean HTML tags
        content = content.replace(/<[^>]*>/g, '');
        
        //console.log('Parsing content for workout:', workout.title?.rendered || 'Unknown');
        //console.log('Content:', content.substring(0, 200) + '...');
        
        // Try to find JSON in content
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            //console.log('Found JSON match:', jsonMatch[0].substring(0, 100) + '...');
            programData = JSON.parse(jsonMatch[0]);
            category = programData.category || 'General';
            workoutType = programData.type || 'easy';
            //console.log('Parsed program data:', programData);
        } else {
            //console.log('No JSON found in content');
        }
    } catch (e) {
        console.warn('Failed to parse JSON from workout:', workout.title?.rendered || 'Unknown', e);
    }
    
    // Get workout type color
    const typeColor = getWorkoutTypeColor(workoutType);
    
    card.className = `workout-card bg-white border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer ${typeColor}`;
    card.setAttribute('data-category', category);
    card.setAttribute('draggable', 'true');
    card.setAttribute('ondragstart', 'dragWordPressWorkout(event)');
    card.setAttribute('data-workout-id', workout.id);
    card.setAttribute('data-workout-index', index);
    
    // Get featured image if available
    const featuredImage = workout._embedded?.['wp:featuredmedia']?.[0]?.source_url || 'ruanglari.png';
    
    card.innerHTML = `
        <div class="flex items-start justify-between mb-2">
            <h4 class="font-semibold text-sm">${workout.title?.rendered || 'Untitled Workout'}</h4>
            <span class="text-xs bg-gray-100 px-2 py-1 rounded">${category}</span>
        </div>
        ${programData ? `
            <div class="text-xs text-gray-600 space-y-1">
                ${programData.program_name ? `<div>📋 ${programData.program_name}</div>` : ''}
                ${programData.program && Array.isArray(programData.program) ? `<div>🏃 ${programData.program.length} sesi latihan</div>` : ''}
                ${programData.workouts && Array.isArray(programData.workouts) ? `<div>🏃 ${programData.workouts.length} sesi latihan</div>` : ''}
                ${programData.category ? `<div>🏷️ ${programData.category}</div>` : ''}
                ${programData.difficulty ? `<div>⚡ ${programData.difficulty}</div>` : ''}
            </div>
        ` : `
            <div class="text-xs text-gray-600">
                <div>📝 ${workout.excerpt?.rendered?.replace(/<[^>]*>/g, '').substring(0, 100)}...</div>
            </div>
        `}
        <div class="mt-3 flex gap-2">
            <button class="flex-1 bg-blue-500 text-white text-xs py-1 px-2 rounded hover:bg-blue-600" onclick="selectWordPressWorkoutProgram(${workout.id}, ${index})">
                📅 Mulai Program Lengkap
            </button>
            <button class="bg-green-500 text-white text-xs py-1 px-2 rounded hover:bg-green-600" onclick="viewWorkoutDetails(${workout.id})">
                Detail
            </button>
        </div>        
    `;
    
    return card;
}

// Create workout card (legacy function for local workouts)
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

// Select workout program (legacy for local workouts)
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

// Select WordPress workout program
async function selectWordPressWorkoutProgram(workoutId, index) {
    try {
        // Fetch workout details
        const response = await fetch(`https://ruanglari.com/wp-json/wp/v2/workout/${workoutId}`);
        const workout = await response.json();
        //console.log(workout);
        // Parse JSON program from content
        let programData = null;
        try {
            let content = '';
            
            // Try content first
            if (workout.content?.rendered) {
                content = workout.content.rendered;
            } else if (workout.content) {
                content = workout.content;
            } else if (workout.excerpt?.rendered) {
                content = workout.excerpt.rendered;
            } else if (workout.excerpt) {
                content = workout.excerpt;
            }
            
            // Clean HTML tags
            content = content.replace(/<[^>]*>/g, '');
            
            //console.log('Select - Parsing content for workout:', workout.title?.rendered || 'Unknown');
            //console.log('Select - Content:', content.substring(0, 200) + '...');
            
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                //console.log('Select - Found JSON match:', jsonMatch[0].substring(0, 100) + '...');
                programData = JSON.parse(jsonMatch[0]);
                //console.log('Select - Parsed program data:', programData);
            } else {
                //console.log('Select - No JSON found in content');
            }
        } catch (e) {
            console.warn('Select - Failed to parse JSON from workout:', workout.title?.rendered, e);
        }
        
        // Create workout object
        let workoutText = '';
        if (programData) {
            if (programData.weeks && programData.weeks.length > 0) {
                // Multi-week program
                workoutText = `${programData.program_name || workout.title?.rendered} - ${programData.duration_weeks || 1} minggu`;
            } else {
                // Single workout
                workoutText = formatWorkoutText(programData);
            }
        } else {
            workoutText = workout.title?.rendered || 'Untitled Workout';
        }
        
        selectedWorkoutProgram = {
            id: workout.id,
            name: workout.title?.rendered || 'Untitled Workout',
            type: programData?.type || 'easy',
            category: programData?.category || 'General',
            distance: programData?.distance || 0,
            pace: programData?.pace || '',
            recovery: programData?.recovery || '',
            duration: programData?.duration || 0,
            workout: workoutText,
            programData: programData
        };
        
        //console.log('Select - Selected workout program:', selectedWorkoutProgram);
        
        // Open start program modal
        const modal = document.getElementById('startProgramModal');
        if (modal) {
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('programStartDate').value = today;
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }
        
    } catch (error) {
        console.error('Error selecting workout:', error);
        alert('Gagal memuat detail workout. Silakan coba lagi.');
    }
}

// Format workout text from program data
function formatWorkoutText(programData) {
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
    
    const type = programData.type || 'easy';
    const icon = typeIcons[type] || '🏃';
    const name = programData.name || typeNames[type] || 'Workout';
    
    let workoutText = `${icon} ${name}`;
    
    if (programData.distance) {
        workoutText += `: ${programData.distance} km`;
    }
    
    if (programData.pace) {
        workoutText += ` @ ${programData.pace} min/km`;
    }
    
    if (programData.recovery) {
        workoutText += ` (Recovery: ${programData.recovery})`;
    }
    
    return workoutText;
}

// View workout details
function viewWorkoutDetails(workoutId) {
    // Open workout in new tab
    window.open(`https://ruanglari.com/workout/${workoutId}`, '_blank');
}

// Start selected program
function startSelectedProgram() {
    const startDate = document.getElementById('programStartDate').value;
    if (!startDate) {
        alert('Harap pilih tanggal mulai program!');
        return;
    }
    
    // Auto-reset existing program before starting new one
    autoResetOnNewProgram();
    
    // Check if it's a predefined program
    if (selectedPredefinedProgram) {
        startPredefinedProgram(startDate);
        return;
    }
    
    // Handle WordPress/other programs
    if (!selectedWorkoutProgram) {
        alert('Tidak ada program yang dipilih!');
        return;
    }
    
    // Add complete program to manual activities
    const saved = loadProgramFromStorage() || {};
    const manual = saved.manual || [];
    
    // Add program using simple format like localStorage
    if (selectedWorkoutProgram.programData && selectedWorkoutProgram.programData.program && Array.isArray(selectedWorkoutProgram.programData.program)) {
        // Program format like localStorage
        const programData = selectedWorkoutProgram.programData;
        const startDateObj = new Date(startDate);
        let totalSessions = 0;
        
        programData.program.forEach((session, index) => {
            const sessionDate = new Date(startDateObj);
            sessionDate.setDate(startDateObj.getDate() + index);
            
            // Format date consistently with DD/MM/YYYY format
            const day = sessionDate.getDate().toString().padStart(2, '0');
            const month = (sessionDate.getMonth() + 1).toString().padStart(2, '0');
            const year = sessionDate.getFullYear();
            const formattedDate = `${day}/${month}/${year}`;
            
            manual.push({
                date: formattedDate,
                text: session.workout || session.text || session
            });
            totalSessions++;
        });
        
        //console.log('Added predefined program sessions:', manual.slice(-totalSessions));
        alert(`Program lengkap "${programData.program_name || selectedWorkoutProgram.name}" berhasil dimulai!\n🏃 ${totalSessions} sesi latihan`);
    } else if (selectedWorkoutProgram.programData && selectedWorkoutProgram.programData.workouts && Array.isArray(selectedWorkoutProgram.programData.workouts)) {
        // Alternative format with workouts array
        const programData = selectedWorkoutProgram.programData;
        const startDateObj = new Date(startDate);
        let totalSessions = 0;
        
        programData.workouts.forEach((workoutItem, index) => {
            const sessionDate = new Date(startDateObj);
            sessionDate.setDate(startDateObj.getDate() + index);
            
            manual.push({
                date: sessionDate.toLocaleDateString('id-ID'),
                text: workoutItem.workout || workoutItem.text || workoutItem
            });
            totalSessions++;
        });
        
        alert(`Program lengkap "${programData.program_name || selectedWorkoutProgram.name}" berhasil dimulai!\n🏃 ${totalSessions} sesi latihan`);
    } else {
        // Single workout
        const startDateObj = new Date(startDate);
        const day = startDateObj.getDate().toString().padStart(2, '0');
        const month = (startDateObj.getMonth() + 1).toString().padStart(2, '0');
        const year = startDateObj.getFullYear();
        const formattedDate = `${day}/${month}/${year}`;
        
        manual.push({
            date: formattedDate,
            text: selectedWorkoutProgram.workout
        });
        
        //console.log('Added single workout:', { date: formattedDate, text: selectedWorkoutProgram.workout });
        alert(`Workout "${selectedWorkoutProgram.name}" berhasil dimulai!`);
    }
    
    saved.manual = manual;
    saveProgramToStorage(saved);
    
    //console.log('Final saved data:', saved);
    //console.log('Manual activities count:', manual.length);
    
    // Refresh calendar
    const program = saved.program || [];
    const programStartDate = saved.formData ? new Date(saved.formData.tanggalMulai) : new Date();
    renderCalendar(program, programStartDate);
    
    closeStartProgramModal();
    closeWorkoutPoolModal();
}

// Start predefined program (convert to same format as generated program)
function startPredefinedProgram(startDate) {
    if (!selectedPredefinedProgram) {
        alert('Tidak ada program predefined yang dipilih!');
        return;
    }
    
    const program = selectedPredefinedProgram;
    const startDateObj = new Date(startDate);
    
    // Create program data in same format as generateProgram
    const generatedProgram = [];
    let sessionNumber = 1;
    
    program.program.forEach((workout, index) => {
        const sessionDate = new Date(startDateObj);
        sessionDate.setDate(startDateObj.getDate() + index);
        
        // Format date consistently with DD/MM/YYYY format (same as generateProgram)
        const day = sessionDate.getDate().toString().padStart(2, '0');
        const month = (sessionDate.getMonth() + 1).toString().padStart(2, '0');
        const year = sessionDate.getFullYear();
        const formattedDate = `${day}/${month}/${year}`;
        
        generatedProgram.push({
            number: sessionNumber++,
            date: formattedDate,
            workout: workout
        });
    });
    
    // Create form data for consistency
    const formData = {
        tanggalMulai: startDate,
        targetLatihan: program.category,
        durasiMinggu: 1, // Predefined programs are 1 week cycles
        kemampuanLari: program.difficulty,
        programName: program.title
    };
    
    // Save to localStorage in same format as generateProgram
    const payload = { formData, program: generatedProgram };
    saveProgramToStorage(payload);
    
    // Display program like generateProgram does
    displayProgram(generatedProgram);
    
    // Show output table and update button
    const output = document.getElementById('output');
    if (output) output.classList.remove('hidden');
    updateProgramButton(true);
    
    // Render calendar with the program
    renderCalendar(generatedProgram, startDateObj);
    
    // Clear selection
    selectedPredefinedProgram = null;
    
    // Close modals
    closeStartProgramModal();
    closeWorkoutPoolModal();
    
    // Hide sidebar on mobile after program generation
    if (window.innerWidth < 768) {
        closeMobileMenu();
    }
    
    // Scroll to calendar
    const container = document.getElementById('calendarContainer');
    if (container) {
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    
    alert(`Program "${program.title}" berhasil dimulai!\n🏃 ${program.program.length} sesi latihan`);
}

// Get day offset for session day
function getDayOffset(dayName) {
    const days = {
        'Senin': 0,
        'Selasa': 1,
        'Rabu': 2,
        'Kamis': 3,
        'Jumat': 4,
        'Sabtu': 5,
        'Minggu': 6
    };
    return days[dayName] || 0;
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

function dragWordPressWorkout(ev) {
    ev.dataTransfer.setData("text", ev.target.getAttribute('data-workout-id'));
    ev.dataTransfer.setData("type", "wordpress");
}

function drop(ev) {
    ev.preventDefault();
    const workoutId = ev.dataTransfer.getData("text");
    const type = ev.dataTransfer.getData("type");
    const targetDate = ev.target.getAttribute('data-date');
    
    if (!targetDate) return;
    
    if (type === "wordpress") {
        // Handle WordPress workout
        handleWordPressWorkoutDrop(workoutId, targetDate);
    } else if (type === "predefined") {
        // Handle predefined program
        handlePredefinedProgramDrop(workoutId, targetDate);
    } else {
        // Handle local workout
        const saved = loadWorkoutPoolFromStorage();
        const workoutIndex = parseInt(workoutId);
        
        if (workoutIndex >= 0 && saved[workoutIndex]) {
            const workout = saved[workoutIndex];
            addWorkoutToCalendar(workout.workout, targetDate, workout.name);
        }
    }
}

// Handle WordPress workout drop
async function handleWordPressWorkoutDrop(workoutId, targetDate) {
    try {
        // Fetch workout details
        const response = await fetch(`https://ruanglari.com/wp-json/wp/v2/workout/${workoutId}`);
        const workout = await response.json();
        
        // Parse JSON program from content - simple format like localStorage
        let programData = null;
        try {
            let content = '';
            
            // Try content first
            if (workout.content?.rendered) {
                content = workout.content.rendered;
            } else if (workout.content) {
                content = workout.content;
            } else if (workout.excerpt?.rendered) {
                content = workout.excerpt.rendered;
            } else if (workout.excerpt) {
                content = workout.excerpt;
            }
            
            // Clean HTML tags
            content = content.replace(/<[^>]*>/g, '');
            
            //console.log('Drop - Parsing content for workout:', workout.title?.rendered || 'Unknown');
            //console.log('Drop - Content:', content.substring(0, 200) + '...');
            
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                //console.log('Drop - Found JSON match:', jsonMatch[0].substring(0, 100) + '...');
                programData = JSON.parse(jsonMatch[0]);
                //console.log('Drop - Parsed program data:', programData);
            } else {
                //console.log('Drop - No JSON found in content');
            }
        } catch (e) {
            console.warn('Drop - Failed to parse JSON from workout:', workout.title?.rendered, e);
        }
        
        // Add program to calendar using simple format like localStorage
        const saved = loadProgramFromStorage() || {};
        const manual = saved.manual || [];
        const workoutName = workout.title?.rendered || 'Untitled Workout';
        
        if (programData && programData.program && Array.isArray(programData.program)) {
            // Program format like localStorage - add all sessions starting from target date
            const startDate = new Date(targetDate.split('/').reverse().join('-'));
            let totalSessions = 0;
            
            programData.program.forEach((session, index) => {
                const sessionDate = new Date(startDate);
                sessionDate.setDate(startDate.getDate() + index);
                
                manual.push({
                    date: sessionDate.toLocaleDateString('id-ID'),
                    text: session.workout || session.text || session
                });
                totalSessions++;
            });
            
            alert(`Program lengkap "${programData.program_name || workoutName}" berhasil ditambahkan!\n🏃 ${totalSessions} sesi latihan`);
        } else if (programData && programData.workouts && Array.isArray(programData.workouts)) {
            // Alternative format with workouts array
            const startDate = new Date(targetDate.split('/').reverse().join('-'));
            let totalSessions = 0;
            
            programData.workouts.forEach((workoutItem, index) => {
                const sessionDate = new Date(startDate);
                sessionDate.setDate(startDate.getDate() + index);
                
                manual.push({
                    date: sessionDate.toLocaleDateString('id-ID'),
                    text: workoutItem.workout || workoutItem.text || workoutItem
                });
                totalSessions++;
            });
            
            alert(`Program lengkap "${programData.program_name || workoutName}" berhasil ditambahkan!\n🏃 ${totalSessions} sesi latihan`);
        } else {
            // Single workout - add to target date
            let workoutText = '';
            if (programData && programData.workout) {
                workoutText = programData.workout;
            } else if (programData && programData.text) {
                workoutText = programData.text;
            } else {
                workoutText = workoutName;
            }
            
            manual.push({
                date: targetDate,
                text: workoutText
            });
            
            alert(`Workout "${workoutName}" berhasil ditambahkan ke ${targetDate}!`);
        }
        
        saved.manual = manual;
        saveProgramToStorage(saved);
        
        // Refresh calendar
        const program = saved.program || [];
        const programStartDate = saved.formData ? new Date(saved.formData.tanggalMulai) : new Date();
        renderCalendar(program, programStartDate);
        
    } catch (error) {
        console.error('Error handling workout drop:', error);
        alert('Gagal menambahkan workout ke kalender. Silakan coba lagi.');
    }
}

// Format workout text from session data
function formatWorkoutTextFromSession(session, programData) {
    const typeIcons = {
        'Easy Run': '🏃',
        'Interval': '⚡',
        'Tempo Run': '🔥',
        'Long Run': '🏃‍♂️',
        'Race Day': '🏁',
        'Recovery Run': '🧘'
    };
    
    const icon = typeIcons[session.workout] || '🏃';
    let workoutText = `${icon} ${session.workout}`;
    
    if (session.distance) {
        workoutText += `: ${session.distance} km`;
    }
    
    if (session.pace) {
        workoutText += ` @ ${session.pace} min/km`;
    }
    
    if (session.recovery) {
        workoutText += ` (Recovery: ${session.recovery})`;
    }
    
    return workoutText;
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
    
    // Register Service Worker for PWA
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js')
                .then((registration) => {
                    console.log('SW registered: ', registration);
                })
                .catch((registrationError) => {
                    console.log('SW registration failed: ', registrationError);
                });
        });
    }
});

// ====== Mobile Menu Functions ======
function toggleMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('mobileMenuOverlay');
    const btn = document.getElementById('mobileMenuBtn');
    const body = document.body;
    
    if (sidebar.classList.contains('-translate-x-full')) {
        // Open menu
        sidebar.classList.remove('-translate-x-full');
        sidebar.classList.add('translate-x-0', 'sidebar-open');
        overlay.classList.remove('hidden');
        body.classList.add('sidebar-open');
        btn.innerHTML = `
            <svg class="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
        `;
    } else {
        // Close menu
        closeMobileMenu();
    }
}

function closeMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('mobileMenuOverlay');
    const btn = document.getElementById('mobileMenuBtn');
    const body = document.body;
    
    sidebar.classList.add('-translate-x-full');
    sidebar.classList.remove('translate-x-0', 'sidebar-open');
    overlay.classList.add('hidden');
    body.classList.remove('sidebar-open');
    btn.innerHTML = `
        <svg class="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
        </svg>
    `;
}

function generateDynamicJackDanielsProgram(category, targetTime, difficulty, totalWeeks) {
    // Limit totalWeeks to prevent too many sessions
    if (totalWeeks > 12) {
        console.warn(`Total weeks ${totalWeeks} is too high, limiting to 12 weeks`);
        totalWeeks = 12;
    }
    
    // Fungsi untuk mengonversi target waktu menjadi pace (menit per km)
    function getPace(targetTime) {
        const timeParts = targetTime.split(':').map(Number);
        
        // Handle different time formats
        let totalMinutes;
        if (timeParts.length === 2) {
            // Format MM:SS (e.g., "30:00" for 30 minutes)
            totalMinutes = timeParts[0] + timeParts[1] / 60;
        } else if (timeParts.length === 3) {
            // Format HH:MM:SS (e.g., "1:30:00" for 1 hour 30 minutes)
            totalMinutes = timeParts[0] * 60 + timeParts[1] + timeParts[2] / 60;
        } else {
            // Fallback: assume it's minutes only
            totalMinutes = timeParts[0];
        }
        
        // Convert total time to pace per km based on category
        let distanceKm;
        if (category === '5K') distanceKm = 5;
        else if (category === '10K') distanceKm = 10;
        else if (category === 'Half Marathon' || category === 'HM') distanceKm = 21.1;
        else if (category === 'Full Marathon' || category === 'FM') distanceKm = 42.2;
        else distanceKm = 5; // Default to 5K
        
        return totalMinutes / distanceKm;  // pace dalam menit per km
    }
    
    // Helper function untuk mengkonversi string pace ke number
    function parsePaceString(paceString) {
        if (typeof paceString === 'string' && paceString.includes(':')) {
            const [minutes, seconds] = paceString.split(':').map(Number);
            return minutes + seconds / 60;
        }
        return typeof paceString === 'number' ? paceString : 0;
    }
    
    // Helper function untuk mengkonversi pace desimal ke format MM:SS
    function formatPaceToMMSS(paceInMinutes) {
        if (typeof paceInMinutes !== 'number' || isNaN(paceInMinutes)) {
            return '0:00';
        }
        const minutes = Math.floor(paceInMinutes);
        const seconds = Math.round((paceInMinutes - minutes) * 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    // Menentukan pace target berdasarkan kategori dan waktu target
    let targetPace = getPace(targetTime);
    
    // Gunakan calculatePaces untuk mendapatkan pace yang lebih akurat
    let paces = null;
    try {
        if (category === '5K') {
            paces = calculatePaces(5, targetTime);
            // Convert string pace to number for calculations
            if (paces && paces.easy) {
                const [minutes, seconds] = paces.easy.split(':').map(Number);
                targetPace = minutes + seconds / 60;
            }
        } else if (category === '10K') {
            paces = calculatePaces(10, targetTime);
            if (paces && paces.easy) {
                const [minutes, seconds] = paces.easy.split(':').map(Number);
                targetPace = minutes + seconds / 60;
            }
        } else if (category === 'Half Marathon' || category === 'HM') {
            paces = calculatePaces(21.1, targetTime);
            if (paces && paces.easy) {
                const [minutes, seconds] = paces.easy.split(':').map(Number);
                targetPace = minutes + seconds / 60;
            }
        } else if (category === 'Full Marathon' || category === 'FM') {
            paces = calculatePaces(42.2, targetTime);
            if (paces && paces.easy) {
                const [minutes, seconds] = paces.easy.split(':').map(Number);
                targetPace = minutes + seconds / 60;
            }
        }
    } catch (error) {
        console.warn('Error calculating paces, using fallback:', error);
        paces = null;
    }
    const is5K = category === '5K';
    const is10K = category === '10K';
    const isFM = category === 'FM';

    // Menentukan variabel berdasarkan kesulitan
    let easyRunDistance, tempoRunDistance, intervalReps, longRunDistance, crossTrainingTime;

    if (difficulty === 'Pemula') {
        easyRunDistance = 4;
        tempoRunDistance = 3;
        intervalReps = 4;
        longRunDistance = 6;
        crossTrainingTime = 30; // Cross-training dalam menit
    } else if (difficulty === 'Menengah') {
        easyRunDistance = 5;
        tempoRunDistance = 4;
        intervalReps = 5;
        longRunDistance = 8;
        crossTrainingTime = 40; // Cross-training dalam menit
    } else if (difficulty === 'Mahir') {
        easyRunDistance = 6;
        tempoRunDistance = 5;
        intervalReps = 6;
        longRunDistance = 12;
        crossTrainingTime = 45; // Cross-training dalam menit
    }

    // Menyesuaikan intensitas dan volume berdasarkan minggu (dinamis untuk semua minggu)
    function getWeeklyProgression(week, totalWeeks) {
        // Fase program: Base (25%), Build (50%), Peak (15%), Taper (10%)
        const baseWeeks = Math.max(1, Math.floor(totalWeeks * 0.25));
        const buildWeeks = Math.floor(totalWeeks * 0.5);
        const peakWeeks = Math.floor(totalWeeks * 0.15);
        const taperWeeks = Math.max(1, totalWeeks - baseWeeks - buildWeeks - peakWeeks);
        
        let phase = 'base';
        if (week <= baseWeeks) {
            phase = 'base';
        } else if (week <= baseWeeks + buildWeeks) {
            phase = 'build';
        } else if (week <= baseWeeks + buildWeeks + peakWeeks) {
            phase = 'peak';
        } else {
            phase = 'taper';
        }
        
        // Progression berdasarkan fase
        switch (phase) {
            case 'base':
                return {
                    paceAdjustment: 1.2 - (week - 1) * 0.1,
                    longRunMultiplier: 0.8 + (week - 1) * 0.1,
                    crossTrainingAdjustment: 1.0 + (week - 1) * 0.05
                };
            case 'build':
                const buildWeek = week - baseWeeks;
                return {
                    paceAdjustment: 0.8 - buildWeek * 0.1,
                    longRunMultiplier: 1.0 + buildWeek * 0.15,
                    crossTrainingAdjustment: 1.1 + buildWeek * 0.05
                };
            case 'peak':
                return {
                    paceAdjustment: 0.2,
                    longRunMultiplier: 1.8,
                    crossTrainingAdjustment: 1.3
                };
            case 'taper':
                return {
                    paceAdjustment: 0.5,
                    longRunMultiplier: 1.2 - (week - baseWeeks - buildWeeks - peakWeeks) * 0.2,
                    crossTrainingAdjustment: 1.0
                };
            default:
                return {
                    paceAdjustment: 1.0,
                    longRunMultiplier: 1.0,
                    crossTrainingAdjustment: 1.0
                };
        }
    }

    let program = [];
    
    // Generate a more reasonable program - focus on key training days per week
    // Instead of 7 days per week, generate 5-6 key training sessions per week
    const maxSessions = Math.min(totalWeeks * 6, 50); // Limit to 50 sessions max
    
    for (let week = 1; week <= totalWeeks; week++) {
        const { paceAdjustment, longRunMultiplier, crossTrainingAdjustment } = getWeeklyProgression(week, totalWeeks);
        
        // Week progression multipliers
        const weekProgress = (week - 1) / (totalWeeks - 1);
        const distanceMultiplier = 1 + weekProgress * 0.3;
        
        // Session 1: Easy Run
        const easyPace = paces ? parsePaceString(paces.easy) : (targetPace + paceAdjustment);
        program.push(`🏃 Easy Run: ${(easyRunDistance * distanceMultiplier).toFixed(1)} km @ ${formatPaceToMMSS(easyPace)} min/km`);
        
        // Session 2: Interval Training (varies by week)
        const intervalPace = paces ? parsePaceString(paces.interval400) : (targetPace - 0.5);
        const intervalVariations = [
            `⚡ Interval: ${intervalReps}x400m @ ${formatPaceToMMSS(intervalPace)} min/km, 90s rest`,
            `⚡ Interval: ${intervalReps}x800m @ ${formatPaceToMMSS(intervalPace + 0.2)} min/km, 2 min rest`,
            `⚡ Fartlek: 6x2min @ ${formatPaceToMMSS(intervalPace + 0.3)} min/km, 1min easy`,
            `⚡ Pyramid: 200m-400m-800m-400m-200m @ ${formatPaceToMMSS(intervalPace + 0.1)} min/km`
        ];
        const variationIndex = (week - 1) % intervalVariations.length;
        program.push(intervalVariations[variationIndex]);
        
        // Session 3: Tempo Run
        const tempoPace = paces ? parsePaceString(paces.tempo) : (targetPace + 0.3);
        program.push(`🔥 Tempo Run: ${(tempoRunDistance * distanceMultiplier).toFixed(1)} km @ ${formatPaceToMMSS(tempoPace)} min/km`);
        
        // Session 4: Easy Run (shorter)
        const easyPace2 = paces ? parsePaceString(paces.easy) : (targetPace + paceAdjustment + 0.5);
        program.push(`🏃 Easy Run: ${(easyRunDistance * 0.8).toFixed(1)} km @ ${formatPaceToMMSS(easyPace2)} min/km`);
        
        // Session 5: Long Run (skip on last week for race prep)
        const longRunPace = paces ? parsePaceString(paces.easy) : (targetPace + 1.0);
        if (week < totalWeeks) {
            program.push(`🏃‍♂️ Long Run: ${(longRunDistance * longRunMultiplier).toFixed(1)} km @ ${formatPaceToMMSS(longRunPace)} min/km`);
        } else {
            const racePace = paces ? parsePaceString(paces.tempo) : (targetPace + 0.5);
            program.push(`🏃 Race Prep: ${(easyRunDistance * 0.6).toFixed(1)} km @ ${formatPaceToMMSS(racePace)} min/km`);
        }
        
        // Session 6: Recovery/Cross-training (alternate)
        if (week % 2 === 0) {
            const recoveryPace = paces ? parsePaceString(paces.easy) + 1.0 : (targetPace + 1.5);
            program.push(`🏃‍♂️ Recovery Run: ${(easyRunDistance * 0.7).toFixed(1)} km @ ${formatPaceToMMSS(recoveryPace)} min/km`);
        } else {
            program.push(`🚴 Cross-Training: ${Math.round(crossTrainingTime * crossTrainingAdjustment)} menit`);
        }
        
        // Stop if we've reached max sessions
        if (program.length >= maxSessions) {
            break;
        }
    }

    //console.log(`Generated dynamic program: ${category} ${targetTime} ${difficulty} ${totalWeeks}w = ${program.length} sessions`);
    return program;
}


// ====== Predefined Programs (Jack Daniel's Formula) ======
function getPredefinedPrograms() {
    const programs = [];
    
    
    try {
        programs.push({
            id: 'program-5k-sub30',
            title: 'Program 5K Sub 30 Menit',
            category: '5K',
            difficulty: 'Pemula',
            target_time: '30:00',
            description: 'Program 4 minggu untuk mencapai 5K dalam 30 menit',
            program: generateDynamicJackDanielsProgram('5K', '30:00', 'Pemula', 4)
        });
    } catch (error) {
        console.error('Error generating 5K Sub 30 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-5k-sub45',
            title: 'Program 5K Sub 45 Menit',
            category: '5K',
            difficulty: 'Pemula',
            target_time: '45:00',
            description: 'Program 4 minggu untuk mencapai 5K dalam 45 menit',
            program: generateDynamicJackDanielsProgram('5K', '45:00', 'Pemula', 4)
        });
    } catch (error) {
        console.error('Error generating 5K Sub 45 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-5k-sub40',
            title: 'Program 5K Sub 40 Menit',
            category: '5K',
            difficulty: 'Pemula',
            target_time: '40:00',
            description: 'Program 4 minggu untuk mencapai 5K dalam 40 menit',
            program: generateDynamicJackDanielsProgram('5K', '40:00', 'Pemula', 4)
        });
    } catch (error) {
        console.error('Error generating 5K Sub 40 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-5k-sub35',
            title: 'Program 5K Sub 35 Menit',
            category: '5K',
            difficulty: 'Pemula',
            target_time: '35:00',
            description: 'Program 4 minggu untuk mencapai 5K dalam 35 menit',
            program: generateDynamicJackDanielsProgram('5K', '35:00', 'Pemula', 4)
        });
    } catch (error) {
        console.error('Error generating 5K Sub 35 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-5k-sub25',
            title: 'Program 5K Sub 25 Menit',
            category: '5K',
            difficulty: 'Menengah',
            target_time: '25:00',
            description: 'Program 4 minggu untuk mencapai 5K dalam 25 menit',
            program: generateDynamicJackDanielsProgram('5K', '25:00', 'Menengah', 4)
        });
    } catch (error) {
        console.error('Error generating 5K Sub 25 program:', error);
    }
    try {
        programs.push({
            id: 'program-5k-sub20',
            title: 'Program 5K Sub 20 Menit',
            category: '5K',
            difficulty: 'Mahir',
            target_time: '20:00',
            description: 'Program 4 minggu untuk mencapai 5K dalam 20 menit',
            program: generateDynamicJackDanielsProgram('5K', '20:00', 'Mahir', 4)
        });
    } catch (error) {
        console.error('Error generating 5K Sub 20 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-5k-sub18',
            title: 'Program 5K Sub 18 Menit',
            category: '5K',
            difficulty: 'Mahir',
            target_time: '18:00',
            description: 'Program 8 minggu untuk mencapai 5K dalam 18 menit',
            program: generateDynamicJackDanielsProgram('5K', '18:00', 'Mahir', 8)
        });
    } catch (error) {
        console.error('Error generating 5K Sub 18 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-5k-sub17',
            title: 'Program 5K Sub 17 Menit',
            category: '5K',
            difficulty: 'Mahir',
            target_time: '17:00',
            description: 'Program 10 minggu untuk mencapai 5K dalam 17 menit - untuk pelari elite',
            program: generateDynamicJackDanielsProgram('5K', '17:00', 'Mahir', 10)
        });
    } catch (error) {
        console.error('Error generating 5K Sub 17 program:', error);
    }
    
    // Tambahan untuk 10K
    try {
        programs.push({
            id: 'program-10k-sub60',
            title: 'Program 10K Sub 60 Menit',
            category: '10K',
            difficulty: 'Pemula',
            target_time: '60:00',
            description: 'Program 6 minggu untuk mencapai 10K dalam 60 menit',
            program: generateDynamicJackDanielsProgram('10K', '60:00', 'Pemula', 6)
        });
    } catch (error) {
        console.error('Error generating 10K Sub 60 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-10k-sub50',
            title: 'Program 10K Sub 50 Menit',
            category: '10K',
            difficulty: 'Menengah',
            target_time: '50:00',
            description: 'Program 6 minggu untuk mencapai 10K dalam 50 menit',
            program: generateDynamicJackDanielsProgram('10K', '50:00', 'Menengah', 6)
        });
    } catch (error) {
        console.error('Error generating 10K Sub 50 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-10k-sub40',
            title: 'Program 10K Sub 40 Menit',
            category: '10K',
            difficulty: 'Mahir',
            target_time: '40:00',
            description: 'Program 8 minggu untuk mencapai 10K dalam 40 menit',
            program: generateDynamicJackDanielsProgram('10K', '40:00', 'Mahir', 8)
        });
    } catch (error) {
        console.error('Error generating 10K Sub 40 program:', error);
    }
    
    // Tambahan Half Marathon
    try {
        programs.push({
            id: 'program-hm-sub210',
            title: 'Program Half Marathon Sub 2 Jam 10 Menit',
            category: 'HM',
            difficulty: 'Pemula',
            target_time: '2:10:00',
            description: 'Program 10 minggu untuk mencapai Half Marathon dalam 2 jam 10 menit',
            program: generateDynamicJackDanielsProgram('Half Marathon', '2:10:00', 'Pemula', 10)
        });
    } catch (error) {
        console.error('Error generating HM Sub 2:10 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-hm-sub145',
            title: 'Program Half Marathon Sub 1 Jam 45 Menit',
            category: 'HM',
            difficulty: 'Menengah',
            target_time: '1:45:00',
            description: 'Program 12 minggu untuk mencapai Half Marathon dalam 1 jam 45 menit',
            program: generateDynamicJackDanielsProgram('Half Marathon', '1:45:00', 'Menengah', 12)
        });
    } catch (error) {
        console.error('Error generating HM Sub 1:45 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-hm-sub130',
            title: 'Program Half Marathon Sub 1 Jam 30 Menit',
            category: 'HM',
            difficulty: 'Mahir',
            target_time: '1:30:00',
            description: 'Program 12 minggu untuk mencapai Half Marathon dalam 1 jam 30 menit',
            program: generateDynamicJackDanielsProgram('Half Marathon', '1:30:00', 'Mahir', 12)
        });
    } catch (error) {
        console.error('Error generating HM Sub 1:30 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-hm-sub200',
            title: 'Program Half Marathon Sub 2 Jam',
            category: 'HM',
            difficulty: 'Menengah',
            target_time: '2:00:00',
            description: 'Program 10 minggu untuk mencapai Half Marathon dalam 2 jam',
            program: generateDynamicJackDanielsProgram('Half Marathon', '2:00:00', 'Menengah', 10)
        });
    } catch (error) {
        console.error('Error generating HM Sub 2:00 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-hm-sub150',
            title: 'Program Half Marathon Sub 1 Jam 50 Menit',
            category: 'HM',
            difficulty: 'Menengah',
            target_time: '1:50:00',
            description: 'Program 12 minggu untuk mencapai Half Marathon dalam 1 jam 50 menit',
            program: generateDynamicJackDanielsProgram('Half Marathon', '1:50:00', 'Menengah', 12)
        });
    } catch (error) {
        console.error('Error generating HM Sub 1:50 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-hm-sub125',
            title: 'Program Half Marathon Sub 1 Jam 25 Menit',
            category: 'HM',
            difficulty: 'Mahir',
            target_time: '1:25:00',
            description: 'Program 14 minggu untuk mencapai Half Marathon dalam 1 jam 25 menit - untuk pelari elite',
            program: generateDynamicJackDanielsProgram('Half Marathon', '1:25:00', 'Mahir', 14)
        });
    } catch (error) {
        console.error('Error generating HM Sub 1:25 program:', error);
    }
    
    // Tambahan Full Marathon
    try {
        programs.push({
            id: 'program-fm-sub430',
            title: 'Program Full Marathon Sub 4 Jam 30 Menit',
            category: 'FM',
            difficulty: 'Pemula',
            target_time: '4:30:00',
            description: 'Program 16 minggu untuk mencapai Full Marathon dalam 4 jam 30 menit',
            program: generateDynamicJackDanielsProgram('Full Marathon', '4:30:00', 'Pemula', 16)
        });
    } catch (error) {
        console.error('Error generating FM Sub 4:30 program:', error);
    }
    
    try {
        programs.push({
            id: 'program-fm-sub345',
            title: 'Program Full Marathon Sub 3 Jam 45 Menit',
            category: 'FM',
            difficulty: 'Menengah',
            target_time: '3:45:00',
            description: 'Program 16 minggu untuk mencapai Full Marathon dalam 3 jam 45 menit',
            program: generateDynamicJackDanielsProgram('Full Marathon', '3:45:00', 'Menengah', 16)
        });
    } catch (error) {
        console.error('Error generating FM Sub 3:45 program:', error);
    }
    try {
        programs.push({
            id: 'program-fm-sub300',
            title: 'Program Full Marathon Sub 3 Jam',
            category: 'FM',
            difficulty: 'Mahir',
            target_time: '3:00:00',
            description: 'Program 20 minggu untuk mencapai Full Marathon dalam 3 jam',
            program: generateDynamicJackDanielsProgram('Full Marathon', '3:00:00', 'Mahir', 20)
        });
    } catch (error) {
        console.error('Error generating FM Sub 3:00 program:', error);
    }
    
    return programs;
}

// Create predefined program card
function createPredefinedProgramCard(program, index) {
    const card = document.createElement('div');
    card.className = `workout-card bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-lg p-4 hover:shadow-lg transition-all duration-200 cursor-pointer`;
    card.setAttribute('data-category', program.category);
    card.setAttribute('draggable', 'true');
    card.setAttribute('ondragstart', 'dragPredefinedProgram(event)');
    card.setAttribute('data-program-id', program.id);
    card.setAttribute('data-program-index', index);
    
    const difficultyColors = {
        'Pemula': 'bg-green-100 text-green-800',
        'Menengah': 'bg-yellow-100 text-yellow-800', 
        'Mahir': 'bg-red-100 text-red-800'
    };
    
    card.innerHTML = `
        <div class="flex items-start justify-between mb-2">
            <h4 class="font-bold text-sm text-blue-900">${program.title}</h4>
            <span class="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">${program.category}</span>
        </div>
        <div class="text-xs text-gray-600 space-y-1 mb-3">
            <div class="flex items-center justify-between">
                <span class="px-2 py-1 rounded text-xs ${difficultyColors[program.difficulty]}">${program.difficulty}</span>
                <span class="font-mono text-blue-700">Target: ${program.target_time}</span>
            </div>
            <div>🏃 ${program.program.length} sesi latihan</div>
            <div class="text-xs text-gray-500">${program.description}</div>
        </div>
        <div class="mt-3 flex gap-2">
            <button class="flex-1 bg-blue-500 text-white text-xs py-1 px-2 rounded hover:bg-blue-600" onclick="selectPredefinedProgram('${program.id}', ${index})">
                📅 Mulai Program
            </button>
            <button class="bg-green-500 text-white text-xs py-1 px-2 rounded hover:bg-green-600" onclick="viewPredefinedProgramDetails('${program.id}')">
                Detail
            </button>
        </div>
        
    `;
    
    return card;
}

// Select predefined program
function selectPredefinedProgram(programId, index) {
    const programs = getPredefinedPrograms();
    const program = programs.find(p => p.id === programId);
    
    if (program) {
        // Store the predefined program data for later use
        selectedPredefinedProgram = program;
        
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

// View predefined program details
function viewPredefinedProgramDetails(programId) {
    const programs = getPredefinedPrograms();
    const program = programs.find(p => p.id === programId);
    
    if (program) {
        const details = program.program.map((workout, index) => 
            `Hari ${index + 1}: ${workout}`
        ).join('\n');
        
        alert(`${program.title}\n\n${program.description}\n\nTarget: ${program.target_time}\nLevel: ${program.difficulty}\n\nProgram:\n${details}`);
    }
}

// Drag predefined program
function dragPredefinedProgram(ev) {
    ev.dataTransfer.setData("text", ev.target.getAttribute('data-program-id'));
    ev.dataTransfer.setData("type", "predefined");
}

// Handle predefined program drop
function handlePredefinedProgramDrop(programId, targetDate) {
    const programs = getPredefinedPrograms();
    const program = programs.find(p => p.id === programId);
    
    if (program) {
        // Convert DD/MM/YYYY to Date object
        const [day, month, year] = targetDate.split('/');
        const startDateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        
        // Create program data in same format as generateProgram
        const generatedProgram = [];
        let sessionNumber = 1;
        
        program.program.forEach((workout, index) => {
            const sessionDate = new Date(startDateObj);
            sessionDate.setDate(startDateObj.getDate() + index);
            
            // Format date consistently with DD/MM/YYYY format
            const sessionDay = sessionDate.getDate().toString().padStart(2, '0');
            const sessionMonth = (sessionDate.getMonth() + 1).toString().padStart(2, '0');
            const sessionYear = sessionDate.getFullYear();
            const formattedDate = `${sessionDay}/${sessionMonth}/${sessionYear}`;
            
            generatedProgram.push({
                number: sessionNumber++,
                date: formattedDate,
                workout: workout
            });
        });
        
        // Create form data for consistency
        const formData = {
            tanggalMulai: startDateObj.toISOString().split('T')[0],
            targetLatihan: program.category,
            durasiMinggu: 1,
            kemampuanLari: program.difficulty,
            programName: program.title
        };
        
        // Save to localStorage in same format as generateProgram
        const payload = { formData, program: generatedProgram };
        saveProgramToStorage(payload);
        
        // Display program like generateProgram does
        displayProgram(generatedProgram);
        
        // Show output table and update button
        const output = document.getElementById('output');
        if (output) output.classList.remove('hidden');
        updateProgramButton(true);
        
        // Render calendar with the program
        renderCalendar(generatedProgram, startDateObj);
        
        // Scroll to calendar
        const container = document.getElementById('calendarContainer');
        if (container) {
            container.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        
        alert(`Program "${program.title}" berhasil ditambahkan ke kalender!\n🏃 ${program.program.length} sesi latihan`);
    }
}
