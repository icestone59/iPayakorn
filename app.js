// ==========================================
// 🪄 1. ระบบ Auto-Slash เติมเครื่องหมาย / อัตโนมัติ
// ==========================================
const solarDateInput = document.getElementById('solarDate');
if (solarDateInput) {
    solarDateInput.addEventListener('input', function (e) {
        let value = e.target.value.replace(/\D/g, ''); 
        let formatted = '';
        if (value.length > 0) {
            formatted = value.slice(0, 2);
            if (value.length > 2) {
                formatted += '/' + value.slice(2, 4);
                if (value.length > 4) {
                    formatted += '/' + value.slice(4, 8);
                }
            }
        }
        e.target.value = formatted;
    });
}

// ==========================================
// 🔮 2. ฟังก์ชันคำนวณดวงชะตาเลข 7 ตัว 4 ฐาน
// ==========================================
const row1Houses = ["อัตตะ", "หินะ", "ธนัง", "ปิตา", "มาตา", "โภคา", "มัชฌิมา"];
const row2Houses = ["ตนุ", "กดุมภะ", "สหัชชะ", "พันธุ", "ปุตตะ", "อริ", "ปัตตนิ"];
const row3Houses = ["มรณะ", "สุภะ", "กัมมะ", "ลาภะ", "พยายะ", "ทาสา", "ทาสี"];

async function calculateHoroscope() {
    const dateInput = document.getElementById('solarDate').value;
    const timeInput = document.getElementById('birthTime').value;

    if (dateInput.length < 10 || !timeInput) {
        alert('กรุณากรอก วัน/เดือน/ปี พ.ศ. ให้ครบถ้วน และระบุเวลาเกิดครับ');
        return;
    }

    if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined' || SUPABASE_URL.includes('ใส่ URL')) {
        alert('🚨 [ERROR] ไม่พบรหัสเชื่อมต่อฐานข้อมูล โปรดตรวจสอบไฟล์ config.js');
        return;
    }

    const [partsDay, partsMonth, partsYear] = dateInput.split('/').map(Number);
    const yearCE = partsYear - 543;
    const formattedISO = `${yearCE}-${String(partsMonth).padStart(2, '0')}-${String(partsDay).padStart(2, '0')}`;
    
    document.getElementById('predictionBox').innerHTML = `⏳ ระบบกำลังคำนวณผังดวงดาวสถิติโหร...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        let { data: calendarData, error: calendarErr } = await supabaseClient
            .from('thai_calendar_lookup')
            .select('*')
            .eq('solar_date', formattedISO)
            .maybeSingle();

        if (calendarErr) throw calendarErr;

        if (!calendarData) {
            document.getElementById('predictionBox').innerHTML = `❌ ไม่พบข้อมูลของวันที่ ${dateInput} ในปฏิทิน 100 ปี`;
            return;
        }

        let thaiMonth = calendarData.thai_month_number;
        let thaiYear = calendarData.thai_year_number;

        const infoBox = document.getElementById('lunarInfoBox');
        infoBox.classList.remove('hidden');
        infoBox.innerHTML = `📅 ปฏิทิน 100 ปีไทย: "${calendarData.thai_lunar_text}"`;

        let birthDate = new Date(yearCE, partsMonth - 1, partsDay);
        let dayOfWeek = birthDate.getDay(); 
        let thaiDay = dayOfWeek === 0 ? 1 : dayOfWeek + 1;

        const [hours, minutes] = timeInput.split(':').map(Number);
        if (hours < 6) {
            thaiDay = thaiDay - 1;
            if (thaiDay === 0) thaiDay = 7;
        }

        function generateRow(startNum) {
            let row = [];
            for (let i = 0; i < 7; i++) {
                let num = (startNum + i) % 7;
                row.push(num === 0 ? 7 : num);
            }
            return row;
        }

        let row1 = generateRow(thaiDay);    
        let row2 = generateRow(thaiMonth);  
        let row3 = generateRow(thaiYear);   
        let row4 = [];                      

        for (let i = 0; i < 7; i++) {
            row4.push(row1[i] + row2[i] + row3[i]);
        }

        const tableBody = document.getElementById('fortuneTable');
        tableBody.innerHTML = `
            <tr class="transition">
                <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">1. แถววัน</td>
                ${row1.map((n, i) => `
                    <td onclick="selectCell('house', '${row1Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="1" class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10">
                        <div class="text-[10px] md:text-xs text-gray-400 font-sans">${row1Houses[i]}</div>
                        <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                    </td>
                `).join('')}
            </tr>
            <tr class="transition">
                <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">2. แถวเดือน</td>
                ${row2.map((n, i) => `
                    <td onclick="selectCell('house', '${row2Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="2" class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10">
                        <div class="text-[10px] md:text-xs text-gray-400 font-sans">${row2Houses[i]}</div>
                        <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                    </td>
                `).join('')}
            </tr>
            <tr class="transition">
                <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">3. แถวปี</td>
                ${row3.map((n, i) => `
                    <td onclick="selectCell('house', '${row3Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="3" class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10">
                        <div class="text-[10px] md:text-xs text-gray-400 font-sans">${row3Houses[i]}</div>
                        <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                    </td>
                `).join('')}
            </tr>
            <tr class="bg-amber-500/5 border-t-2 border-amber-500/30">
                <td class="p-3 text-xs md:text-sm text-amber-400 text-left font-bold font-sans">4. ฐานกำลัง</td>
                ${row4.map((n, i) => `
                    <td onclick="selectCell('base', 'ฐานกำลัง', ${n}, ${i})" data-col="${i}" class="fortune-cell base-cell cell-btn p-3 transition-all duration-200">
                        <div class="base-label text-[10px] md:text-xs text-amber-500/60 font-sans">กำลัง</div>
                        <div class="base-num text-lg md:text-2xl font-black text-amber-300">${n}</div>
                    </td>
                `).join('')}
            </tr>
        `;

        selectCell('house', 'อัตตะ', row1[0], 0);

    } catch (err) {
        console.error(err);
        alert(`🚨 [ERROR] ไม่สามารถคำนวณผังดวงดาวได้`);
    }
}

// ==========================================
// 🎯 3. ฟังก์ชันควบคุมการคลิกช่องดวงชะตา
// ==========================================
function selectCell(type, name, number, colIndex) {
    handleHighlight(type, number, colIndex);
    loadPrediction(type, name, number);
}

// ==========================================
// 🎨 4. ระบบสาดแสง Highlight ขาวจางใต้เลขฐาน 3
// ==========================================
function handleHighlight(type, number, colIndex) {
    document.querySelectorAll('.fortune-cell').forEach(el => {
        el.classList.remove('bg-white/10', 'border-white/40', 'ring-1', 'ring-white/20', 'bg-white/20', 'border-white/50');
    });
    document.querySelectorAll('.base-label').forEach(el => el.classList.remove('text-white/80'));
    document.querySelectorAll('.base-num').forEach(el => {
        el.classList.remove('text-white');
        el.classList.add('text-amber-300'); 
    });

    if (type === 'house') {
        document.querySelectorAll(`.star-cell[data-star="${number}"]`).forEach(el => {
            el.classList.add('bg-white/10', 'border-white/40', 'ring-1', 'ring-white/20');
        });

        const row3Match = document.querySelector(`.star-cell[data-row="3"][data-star="${number}"]`);
        if (row3Match) {
            const targetCol = row3Match.getAttribute('data-col');
            const baseCell = document.querySelector(`.base-cell[data-col="${targetCol}"]`);
            if (baseCell) {
                baseCell.classList.add('bg-white/20', 'border-white/50');
                baseCell.querySelector('.base-label').classList.add('text-white/80');
                const baseNumEl = baseCell.querySelector('.base-num');
                baseNumEl.classList.remove('text-amber-300');
                baseNumEl.classList.add('text-white');
            }
        }
    } else {
        const baseCell = document.querySelector(`.base-cell[data-col="${colIndex}"]`);
        if (baseCell) {
            baseCell.classList.add('bg-white/20', 'border-white/50');
            baseCell.querySelector('.base-label').classList.add('text-white/80');
            const baseNumEl = baseCell.querySelector('.base-num');
            baseNumEl.classList.remove('text-amber-300');
            baseNumEl.classList.add('text-white');
        }
        document.querySelectorAll(`.star-cell[data-col="${colIndex}"]`).forEach(el => {
            el.classList.add('bg-white/10', 'border-white/40', 'ring-1', 'ring-white/20');
        });
    }
}

// ==========================================
// 📡 5. 🔮 [NEW] ฟังก์ชันถักทอคำทำนาย 4 ฐานประสานอินทรีย์
// ==========================================
async function loadPrediction(type, name, number) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    
    titleBox.innerText = `⏳ กำลังคำนวณโยงสายสัมพันธ์ดวงดาว...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        
        // 1. ค้นหาจุดเกาะเกี่ยวในแถวที่ 3 และฐานที่ 4 ของดาวดวงนี้ก่อนเลย
        let connectedRow3House = "ไม่พบจุดเกาะ";
        let connectedBaseNumber = null;
        
        const row3Match = document.querySelector(`.star-cell[data-row="3"][data-star="${number}"]`);
        if (row3Match) {
            const targetCol = row3Match.getAttribute('data-col');
            connectedRow3House = row3Houses[targetCol];
            const baseCell = document.querySelector(`.base-cell[data-col="${targetCol}"]`);
            if (baseCell) {
                connectedBaseNumber = Number(baseCell.querySelector('.base-num').innerText);
            }
        }

        // 2. ดึงข้อมูล 3 อย่างพร้อมกันจากเบื้องหลัง (Fast Queries ด้วย Promise.all)
        const fetchTasks = [];
        
        // - ดึงคำทำนายภพที่คลิก
        if (type === 'house') {
            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', name).eq('star_number', number).maybeSingle());
        } else {
            fetchTasks.push(Promise.resolve({ data: { prediction_text: `คุณกำลังเจาะลึกที่ตัวเลขฐานกำลังโดยตรง` } }));
        }
        
        // - ดึงคำทำนายภวสัมพันธ์ในแถวที่ 3 (ผลลัพธ์กรรมปลายทาง)
        if (row3Match) {
            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', connectedRow3House).eq('star_number', number).maybeSingle());
        } else {
            fetchTasks.push(Promise.resolve({ data: null }));
        }
        
        // - ดึงคำทำนายฐานกำลังที่ 4 (ฐานรองรับความมั่นคง)
        if (connectedBaseNumber) {
            fetchTasks.push(supabaseClient.from('base_predictions').select('prediction_text').eq('base_number', connectedBaseNumber).maybeSingle());
        } else {
            fetchTasks.push(Promise.resolve({ data: null }));
        }

        const [resCurrent, resRow3, resBase] = await Promise.all(fetchTasks);

        // 3. สกัดข้อความออกมาเตรียมร้อยเรียง
        const textCurrent = resCurrent.data ? resCurrent.data.prediction_text : `ยังไม่มีข้อมูลภพ ${name}`;
        const textRow3 = (resRow3 && resRow3.data) ? resRow3.data.prediction_text : `ไม่มีข้อมูลจุดเกาะแถว 3`;
        const textBase = (resBase && resBase.data) ? resBase.data.prediction_text : `ไม่มีข้อมูลฐานรองรับ`;

        // 4. 🪄 ประกอบร่างถักทอเป็นเรื่องราว 4 ฐานแบบไร้รอยต่อ
        titleBox.innerHTML = `🔮 คัมภีร์วิเคราะห์สายสัมพันธ์ดวงดาว: ดาวเลข ${number}`;
        
        textBox.innerHTML = `
            <div class="space-y-4 text-sm md:text-base leading-relaxed text-gray-200">
                <div class="p-3 bg-white/5 rounded-lg border border-white/10">
                    <span class="text-amber-400 font-bold block mb-1">🎬 1. จุดเริ่มต้นชะตา (ภพ ${name}):</span>
                    <span>เมื่อดาวเลข ${number} สถิตในภพ ${name} ส่งผลให้พื้นดวงดั้งเดิมของคุณระบุว่า: ${textCurrent}</span>
                </div>
                
                <div class="p-3 bg-white/5 rounded-lg border border-white/10">
                    <span class="text-purple-400 font-bold block mb-1">🔄 2. ทางเดินและปลายทางชะตา (โยงเข้าแถว 3 ภพ ${connectedRow3House}):</span>
                    <span>และเมื่อสืบสายสัมพันธ์ตามวิถีดาว ดาวดวงนี้ได้วิ่งไปส่งผลลัพธ์สุดท้ายที่ <strong>ภพ ${connectedRow3House}</strong> ซึ่งหมายความว่า สิ่งที่เกิดขึ้นในตอนแรกจะแปรเปลี่ยนหรือดำเนินไปสู่ทิศทางที่ว่า: ${textRow3}</span>
                </div>
                
                <div class="p-3 bg-white/5 rounded-lg border border-white/10">
                    <span class="text-emerald-400 font-bold block mb-1">🧱 3. รากฐานรองรับความมั่นคง (ฐานกำลังที่ 4 เลข ${connectedBaseNumber || '?' }):</span>
                    <span>โดยดวงชะตาสายนี้ทั้งหมด ถูกค้ำจุนและแบกรับไว้ด้วย พลังของ <strong>ฐานกำลังเลข ${connectedBaseNumber || '?' }</strong> ซึ่งจะเป็นตัวชี้วัดความมั่นคง ความสำเร็จ หรือเป็นทางแก้เคล็ดของเรื่องราวทั้งหมด โดยมีอิทธิพลดังนี้คือ: ${textBase}</span>
                </div>
                
                <div class="pt-2 border-t border-white/10 text-center text-xs text-amber-500/60 font-sans">
                    💡 โหราศาสตร์ 4 ฐานสัมพันธ์: อ่านต้นดวง (แถว 1-2) โยงกรรมปลายทาง (แถว 3) ค้ำด้วยฐานพลัง (แถว 4)
                </div>
            </div>
        `;

    } catch (err) {
        console.error("Stitching Engine Error:", err);
        titleBox.innerHTML = `❌ ระบบถักทอคำทำนายขัดข้อง`;
        textBox.innerHTML = `<span class="text-red-400">Error: ${err.message || err}</span>`;
    }
}