// ==========================================
// 🔮 1. รายชื่อภพดวงชะตา (Global Scope)
// ==========================================
const row1Houses = ["อัตตะ", "หินะ", "ธนัง", "ปิตา", "มาตา", "โภคา", "มัชฌิมา"];
const row2Houses = ["ตนุ", "กดุมภะ", "สหัชชะ", "พันธุ", "ปุตตะ", "อริ", "ปัตตนิ"];
const row3Houses = ["มรณะ", "สุภะ", "กัมมะ", "ลาภะ", "พยายะ", "ทาสา", "ทาสี"];

const standardPowers = { 1: 6, 2: 15, 3: 8, 4: 17, 5: 19, 6: 21, 7: 10 };
const powerToStar = { 6: 1, 15: 2, 8: 3, 17: 4, 19: 5, 21: 6, 10: 7 };
const starNames = { 1: "พระอาทิตย์", 2: "พระจันทร์", 3: "พระอังคาร", 4: "พระพุธ", 5: "พระพฤหัสบดี", 6: "พระศุกร์", 7: "พระเสาร์" };

const thaiDayNames = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];

function getHouseTextColor(houseName) {
    const badHouses = ["หินะ", "อริ", "มรณะ", "พยายะ"];
    return badHouses.includes(houseName) ? "text-red-400/80" : "text-gray-400";
}

// ==========================================
// 🔮 2. ฟังก์ชันคำนวณดวงชะตาเลข 7 ตัว 4 ฐาน
// ==========================================
async function calculateHoroscope() {
    const solarDateEl = document.getElementById('solarDate');
    const birthTimeEl = document.getElementById('birthTime');
    const predBox = document.getElementById('predictionBox');
    
    if (!solarDateEl || !birthTimeEl) {
        alert('🚨 ระบบไม่สามารถระบุช่องกรอกข้อมูลในหน้าเว็บได้');
        return;
    }
    
    const dateInput = solarDateEl.value;
    const timeInput = birthTimeEl.value;

    if (dateInput.length < 10 || !timeInput || !timeInput.includes(':')) {
        alert('กรุณากรอก วัน/เดือน/ปี พ.ศ. ให้ครบถ้วน (เช่น 25/05/2520) และระบุเวลาเกิด (เช่น 10:51) ครับ');
        return;
    }

    if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined' || SUPABASE_URL.includes('ใส่ URL')) {
        alert('🚨 [ERROR] ไม่พบรหัสเชื่อมต่อฐานข้อมูล โปรดตรวจสอบไฟล์ config.js');
        return;
    }

    const [partsDay, partsMonth, partsYear] = dateInput.split('/').map(Number);
    const yearCE = partsYear - 543;
    const formattedISO = `${yearCE}-${String(partsMonth).padStart(2, '0')}-${String(partsDay).padStart(2, '0')}`;
    
    if (predBox) predBox.innerHTML = `⏳ ระบบกำลังคำนวณผังดวงดาวสถิติโหร...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        // 1. ดึงข้อมูลดวงเกิดจาก Database
        let { data: calendarData, error: calendarErr } = await supabaseClient
            .from('thai_calendar_lookup')
            .select('*')
            .eq('solar_date', formattedISO)
            .maybeSingle();

        if (calendarErr) throw calendarErr;

        if (!calendarData) {
            if (predBox) predBox.innerHTML = `❌ ไม่พบข้อมูลของวันที่ ${dateInput} ในปฏิทิน 100 ปี`;
            return;
        }

        let thaiMonth = calendarData.thai_month_number;
        let thaiYear = calendarData.thai_year_number;

        // คำนวณอายุย่างปัจจุบัน (ปี พ.ศ. ปัจจุบัน 2569 - ปี พ.ศ. เกิด + 1)
        const currentYearTH = 2569;
        const currentAgeYang = (currentYearTH - partsYear) + 1;

        // 🎯 [NEW v1.7.0] ดึงและคำนวณหา "วันเวลาปัจจุบันจร (Transit)"
        const now = new Date();
        let nowHours = now.getHours();
        let nowMinutes = now.getMinutes();
        
        // แปลงรูปแบบวันที่ปัจจุบันของฝั่งสากลให้อยู่ในฟอร์แมต ISO YYYY-MM-DD
        let transDate = new Date(now.getTime());
        // ตรวจสอบกฎโหราศาสตร์ไทย: หากเวลาปัจจุบันยังไม่ถึง 06:00 น. ให้ถอยหลังปฏิทินไป 1 วัน
        if (nowHours < 6) {
            transDate.setDate(transDate.getDate() - 1);
        }
        
        let transISO = `${transDate.getFullYear()}-${String(transDate.getMonth() + 1).padStart(2, '0')}-${String(transDate.getDate()).padStart(2, '0')}`;
        let currentDayNameStr = thaiDayNames[transDate.getDay()];
        let currentTimeStr = `${String(nowHours).padStart(2, '0')}:${String(nowMinutes).padStart(2, '0')}`;

        // ทำการคิวรีข้อมูลปฏิทินจันทรคติไทยของ "วันปัจจุบัน (วันนี้)" จาก Supabase
        let { data: transitCalData } = await supabaseClient
            .from('thai_calendar_lookup')
            .select('thai_lunar_text')
            .eq('solar_date', transISO)
            .maybeSingle();

        let transitLunarText = (transitCalData && transitCalData.thai_lunar_text) 
            ? `${currentDayNameStr} ${transitCalData.thai_lunar_text}` 
            : `${currentDayNameStr} (ไม่พบข้อมูลในระบบ)`;

        // ดึงชื่อวันเกิดโหราศาสตร์มาแปะเพิ่มหน้าข้อความวันเกิดดวงเดิม
        let birthDayNameStr = thaiDayNames[new Date(yearCE, partsMonth - 1, partsDay).getDay()];
        const [bHours] = timeInput.split(':').map(Number);
        if (bHours < 6) {
            // หากเกิดก่อน 06:00 น. วันเกิดตามชื่อสัปดาห์จะถอยหลังไป 1 วัน
            let birthDateObj = new Date(yearCE, partsMonth - 1, partsDay);
            birthDateObj.setDate(birthDateObj.getDate() - 1);
            birthDayNameStr = thaiDayNames[birthDateObj.getDay()];
        }

        // แสดงผลในแถบสีทองแยก 2 บรรทัดชัดเจน สวยงามตาม Format เดียวกัน
        const infoBox = document.getElementById('lunarInfoBox');
        if (infoBox) {
            infoBox.classList.remove('hidden');
            infoBox.innerHTML = `
                <div class="flex items-center gap-2">
                    <span>📅</span>
                    <span><strong>วันเกิดจันทรคติ:</strong> ${birthDayNameStr} ${calendarData.thai_lunar_text || ""} | <strong>อายุย่าง:</strong> ${currentAgeYang} ปี</span>
                </div>
                <div class="flex items-center gap-2 border-t border-amber-500/20 pt-1.5 mt-1.5">
                    <span>⚡</span>
                    <span><strong>วันจรปัจจุบัน (Transit):</strong> ${transitLunarText} เวลา ${currentTimeStr} น.</span>
                </div>
            `;
        }

        let birthDate = new Date(yearCE, partsMonth - 1, partsDay);
        let dayOfWeek = birthDate.getDay(); 
        let thaiDay = dayOfWeek === 0 ? 1 : dayOfWeek + 1;

        if (bHours < 6) {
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

        // ==========================================
        // 🎯 [วิธีที่ 1] คำนวณพิกัดแนวนอน (ช่องละ 1 ปี วนลูป 21 ภพ)
        // ==========================================
        let remainderHorizontal = (currentAgeYang - 1) % 21;
        let horizontalRow = Math.floor(remainderHorizontal / 7) + 1;
        let horizontalCol = remainderHorizontal % 7;

        // ==========================================
        // 🎯 [วิธีที่ 2] คำนวณพิกัดแนวดิ่ง (เสวยอายุสะสมตามกำลังดาว)
        // ==========================================
        let targetAgeVertical = currentAgeYang;
        let totalCycleMax = 0;
        for(let i=0; i<7; i++) {
            totalCycleMax += (row1[i] + row2[i] + row3[i]);
        }
        targetAgeVertical = ((targetAgeVertical - 1) % totalCycleMax) + 1;

        let accumulatedAge = 0;
        let verticalCol = 0;
        let verticalRow = 1;

        for (let col = 0; col < 7; col++) {
            let valR1 = row1[col];
            let valR2 = row2[col];
            let valR3 = row3[col];

            if (targetAgeVertical > accumulatedAge && targetAgeVertical <= (accumulatedAge + valR1)) {
                verticalCol = col; verticalRow = 1; break;
            }
            accumulatedAge += valR1;

            if (targetAgeVertical > accumulatedAge && targetAgeVertical <= (accumulatedAge + valR2)) {
                verticalCol = col; verticalRow = 2; break;
            }
            accumulatedAge += valR2;

            if (targetAgeVertical > accumulatedAge && targetAgeVertical <= (accumulatedAge + valR3)) {
                verticalCol = col; verticalRow = 3; break;
            }
            accumulatedAge += valR3;
        }

        // ==========================================
        // 🎨 เรนเดอร์ตารางและจัดวางสัญลักษณ์มุมขวาบนคู่ขนาน ไม่ทับกัน
        // ==========================================
        const tableBody = document.getElementById('fortuneTable');
        if (tableBody) {
            tableBody.innerHTML = `
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">1. แถววัน</td>
                    ${row1.map((n, i) => {
                        const hasArrow = (horizontalRow === 1 && horizontalCol === i);
                        const hasTarget = (verticalRow === 1 && verticalCol === i);
                        const textClass = getHouseTextColor(row1Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row1Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="1" 
                            class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1 right-1 flex gap-0.5 items-center text-[9px] select-none leading-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[10px] md:text-xs font-sans ${textClass}">${row1Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">2. แถวเดือน</td>
                    ${row2.map((n, i) => {
                        const hasArrow = (horizontalRow === 2 && horizontalCol === i);
                        const hasTarget = (verticalRow === 2 && verticalCol === i);
                        const textClass = getHouseTextColor(row2Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row2Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="2" 
                            class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1 right-1 flex gap-0.5 items-center text-[9px] select-none leading-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[10px] md:text-xs font-sans ${textClass}">${row2Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">3. แถวปี</td>
                    ${row3.map((n, i) => {
                        const hasArrow = (horizontalRow === 3 && horizontalCol === i);
                        const hasTarget = (verticalRow === 3 && verticalCol === i);
                        const textClass = getHouseTextColor(row3Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row3Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="3" 
                            class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1 right-1 flex gap-0.5 items-center text-[9px] select-none leading-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[10px] md:text-xs font-sans ${textClass}">${row3Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>
                <tr class="bg-amber-500/5 border-t-2 border-amber-500/30">
                    <td class="p-3 text-xs md:text-sm text-amber-400 text-left font-bold font-sans">4. ฐานกำลัง</td>
                    ${row4.map((n, i) => `
                        <td onclick="selectCell('base', 'ฐานกำลัง', ${n}, ${i})" data-col="${i}" class="fortune-cell base-cell cell-btn p-3 transition-all duration-200 cursor-pointer">
                            <div class="base-label text-[10px] md:text-xs text-amber-500/60 font-sans">กำลัง</div>
                            <div class="base-num text-lg md:text-2xl font-black text-amber-300">${n}</div>
                        </td>
                    `).join('')}
                </tr>
            `;
        }

        selectCell('house', activeHouseName, activeStarNum, verticalCol);

    } catch (err) {
        console.error(err);
        alert(`🚨 [ERROR] ไม่สามารถคำนวณผังดวงดาวได้`);
    }
}

function selectCell(type, name, number, colIndex) {
    handleHighlight(type, number, colIndex);
    loadPrediction(type, name, number, colIndex);
}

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

async function loadPrediction(type, name, number, colIndex) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    
    if (!titleBox || !textBox) return;
    titleBox.innerText = `⏳ กำลังร้อยเรียงคำทำนายชะตาชีวิต...`;
    
    let targetStar = number;
    if (type === 'base') {
        const row3Cell = document.querySelector(`.star-cell[data-row="3"][data-col="${colIndex}"]`);
        if (row3Cell) targetStar = Number(row3Cell.getAttribute('data-star'));
    }

    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        
        const cellR1 = document.querySelector(`.star-cell[data-row="1"][data-star="${targetStar}"]`);
        const cellR2 = document.querySelector(`.star-cell[data-row="2"][data-star="${targetStar}"]`);
        const cellR3 = document.querySelector(`.star-cell[data-row="3"][data-star="${targetStar}"]`);
        
        const houseR1 = cellR1 ? row1Houses[cellR1.getAttribute('data-col')] : '';
        const houseR2 = cellR2 ? row2Houses[cellR2.getAttribute('data-col')] : '';
        const houseR3 = cellR3 ? row3Houses[cellR3.getAttribute('data-col')] : '';
        
        let targetBaseNumber = null;
        if (cellR3) {
            const baseCell = document.querySelector(`.base-cell[data-col="${cellR3.getAttribute('data-col')}"]`);
            if (baseCell) targetBaseNumber = Number(baseCell.querySelector('.base-num').innerText);
        }

        let mirroredStar = undefined;
        if (targetBaseNumber && powerToStar[targetBaseNumber] !== undefined) {
            mirroredStar = powerToStar[targetBaseNumber];
        }

        let textMirroredSummary = "";
        const fetchTasks = [
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR1).eq('star_number', targetStar).maybeSingle(),
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR2).eq('star_number', targetStar).maybeSingle(),
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR3).eq('star_number', targetStar).maybeSingle(),
            targetBaseNumber ? supabaseClient.from('base_predictions').select('prediction_text').eq('base_number', targetBaseNumber).maybeSingle() : Promise.resolve({ data: null })
        ];

        if (mirroredStar && mirroredStar !== targetStar) {
            const cellM1 = document.querySelector(`.star-cell[data-row="1"][data-star="${mirroredStar}"]`);
            const cellM2 = document.querySelector(`.star-cell[data-row="2"][data-star="${mirroredStar}"]`);
            const cellM3 = document.querySelector(`.star-cell[data-row="3"][data-star="${mirroredStar}"]`);
            
            const houseM1 = cellM1 ? row1Houses[cellM1.getAttribute('data-col')] : '';
            const houseM2 = cellM2 ? row2Houses[cellM2.getAttribute('data-col')] : '';
            const houseM3 = cellM3 ? row3Houses[cellM3.getAttribute('data-col')] : '';

            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseM1).eq('star_number', mirroredStar).maybeSingle());
            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseM2).eq('star_number', mirroredStar).maybeSingle());
            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseM3).eq('star_number', mirroredStar).maybeSingle());
        }

        const responses = await Promise.all(fetchTasks);

        let textR1 = responses[0].data ? responses[0].data.prediction_text : 'ดำเนินไปด้วยความราบเรียบ';
        let textR2 = responses[1].data ? responses[1].data.prediction_text : 'มีความมั่นคงในตัวตน';
        let textR3 = responses[2].data ? responses[2].data.prediction_text : 'ส่งผลลัพธ์เป็นไปตามครรลองชีวิต';
        let textBase = responses[3].data ? responses[3].data.prediction_text : 'มีพลังกรรมดีคอยหนุนนำดวงชะตา';

        textR1 = textR1.replace(/^.*?:\s*/, '');
        textR2 = textR2.replace(/^.*?:\s*/, '');
        textR3 = textR3.replace(/^.*?:\s*/, '');
        textBase = textBase.replace(/^.*?:\s*/, '');

        if (mirroredStar && mirroredStar !== targetStar && responses.length > 4) {
            let textM1 = responses[4].data ? responses[4].data.prediction_text : '';
            let textM2 = responses[5].data ? responses[5].data.prediction_text : '';
            let textM3 = responses[6].data ? responses[6].data.prediction_text : '';

            textM1 = textM1.replace(/^.*?:\s*/, '');
            textM2 = textM2.replace(/^.*?:\s*/, '');
            textM3 = textM3.replace(/^.*?:\s*/, '');

            const mirroredStarName = starNames[mirroredStar];
            textMirroredSummary = `ขณะเดียวกัน ชะตาชีวิตสายนี้ยังเกิดเกณฑ์สัมพันธ์แบบสะท้อนเงาเหนี่ยวนำร่วมกับพลังวาสนาของกลุ่มดาว<strong class="text-purple-400">${mirroredStarName} (เลข ${mirroredStar})</strong> ส่งผลให้เกณฑ์ชีวิตมีจุดพลิกผันพลิกฟื้นเชื่อมโยงไปถึงเรื่องราวที่ว่าคุณจะเป็นคน${textM2} อีกทั้งแนวโน้มภารกิจรอบตัวระบุชัดเจนว่า${textM1} และส่งผลให้เป้าหมายบั้นปลายในชีวิตสายสัมพันธ์นี้จะสำเร็จลงตามเกณฑ์พยากรณ์ที่ว่า${textM3} เป็นแรงขับเคลื่อนร่วมกัน`;
        }

        const mainStarName = starNames[targetStar] || `ดาวเลข ${targetStar}`;
        titleBox.innerHTML = `ผลพยากรณ์เจาะลึก: ภพ ${name} (ดาว ${mainStarName} เลข ${number})`;
        
        textBox.innerHTML = `
            <p class="indent-8 text-justify text-gray-300 text-base md:text-lg leading-relaxed">เกณฑ์ดวงชะตาในสายดาวหลัก<strong>${mainStarName} (เลข ${targetStar})</strong> ชี้ชัดว่าในด้านอุปนิสัยและรากฐานตัวตนของคุณนั้น เป็นคน${textR2} ในขณะเดียวกัน วิถีชีวิตรวมถึงการได้รับการสนับสนุนอุ้มชูจากคนรอบข้างระบุว่า${textR1} ซึ่งกระแสชะตาชีวิตทั้งหมดในจุดนี้ จะนำพาความเป็นไปของคุณให้ส่งผลลัพธ์ปลายทางที่เด่นชัดว่า${textR3}</p>
            <p class="indent-8 text-justify text-gray-300 text-base md:text-lg leading-relaxed mt-3 pt-3 border-t border-purple-500/10">นอกจากนี้ วาสนาความสำเร็จในสายสัมพันธ์ดวงนี้ ยังได้รับการโอบอุ้ม แบกรับ และหนุนนำด้วยอิทธิพลแรงกล้าจากพลังของ<strong>ฐานกำลังเลข ${targetBaseNumber || '?' }</strong> ซึ่งคอยส่งผลส่งเสริมอยู่ว่า${textBase} ${textMirroredSummary}</p>
        `;

    } catch (err) {
        console.error("Stitching Engine Error:", err);
    }
}

function clearOutputsOnly() {
    const infoBox = document.getElementById('lunarInfoBox');
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');

    if (infoBox) { infoBox.innerHTML = ''; infoBox.classList.add('hidden'); }
    if (titleBox) titleBox.innerHTML = 'ผลพยากรณ์เจาะลึกจากฐานข้อมูล';
    if (textBox) textBox.innerHTML = 'กรอกข้อมูลวันเกิดแล้วกดปุ่ม "คำนวณดวงชะตา" จากนั้นคลิกเลือกภพที่ต้องการอ่านคำทำนายได้เลยครับ...';
}

function handleDateInput(e) {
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
}

function handleTimeInput(e) {
    let value = e.target.value.replace(/\D/g, '');
    let formatted = '';
    if (value.length > 0) {
        formatted = value.slice(0, 2);
        if (value.length > 2) {
            formatted += ':' + value.slice(2, 4);
        }
    }
    e.target.value = formatted;
}

function initializeApp() {
    const solarDateInput = document.getElementById('solarDate');
    const birthTimeInput = document.getElementById('birthTime');
    const calcBtn = document.getElementById('calculateBtn') || 
                    document.getElementById('btnCalculate') || 
                    document.querySelector('button[onclick*="calculateHoroscope"]');

    if (solarDateInput) {
        solarDateInput.removeEventListener('input', handleDateInput);
        solarDateInput.addEventListener('input', handleDateInput);
        solarDateInput.removeEventListener('focus', clearOutputsOnly);
        solarDateInput.addEventListener('focus', clearOutputsOnly);
    }

    if (birthTimeInput) {
        birthTimeInput.removeEventListener('input', handleTimeInput);
        birthTimeInput.addEventListener('input', handleTimeInput);
        birthTimeInput.removeEventListener('focus', clearOutputsOnly);
        birthTimeInput.addEventListener('focus', clearOutputsOnly);
    }

    if (calcBtn) {
        calcBtn.removeEventListener('click', calculateHoroscope);
        calcBtn.addEventListener('click', calculateHoroscope);
    }
}

window.calculateHoroscope = calculateHoroscope;
window.selectCell = selectCell;
window.clearOutputsOnly = clearOutputsOnly;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}