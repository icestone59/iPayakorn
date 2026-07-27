// ==========================================================================
// 🔮 iPayakorn: transit-engine.js (v1.9.0 ตัวเต็ม สมบูรณ์แบบทุกฟังก์ชัน)
// ระบบคำนวณผังดวงเกิดคู่ขนานดวงจร, ระบบล็อก Package Role และแก้ไขบั๊กเวลา/NaN ทั้งหมด
// ==========================================================================

const row1Houses = ["อัตตะ", "หินะ", "ธนัง", "ปิตา", "มาตา", "โภคา", "มัชฌิมา"];
const row2Houses = ["ตนุ", "กดุมภะ", "สหัชชะ", "พันธุ", "ปุตตะ", "อริ", "ปัตตนิ"];
const row3Houses = ["มรณะ", "สุภะ", "กัมมะ", "ลาภะ", "พยายะ", "ทาสา", "ทาสี"];

const powerToStar = { 6: 1, 15: 2, 8: 3, 17: 4, 19: 5, 21: 6, 10: 7 };
const starNames = { 1: "พระอาทิตย์", 2: "พระจันทร์", 3: "พระอังคาร", 4: "พระพุธ", 5: "พระพฤหัสบดี", 6: "พระศุกร์", 7: "พระเสาร์" };
const thaiDayNames = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];

// --- ตัวแปรควบคุมแอปพลิเคชัน ---
let currentActiveTab = 'static'; 
let userSubscriptionRole = 'Gold'; // 🚨 สิทธิ์จำลองเพื่อทดสอบระบบ: 'Free', 'Gold', 'Diamond'
let activeHouseName = 'ตนุ';
let activeStarNum = 1;
let activeTransitStarNum = 1;
let activeColIndex = 0;

let currentDataRow1 = [], currentDataRow2 = [], currentDataRow3 = [], currentDataRow4 = [];
let currentDataRow1Trans = [], currentDataRow2Trans = [], currentDataRow3Trans = [];

function getHouseTextColor(houseName) {
    const badHouses = ["หินะ", "อริ", "มรณะ", "พยายะ"];
    return badHouses.includes(houseName) ? "text-red-400/90" : "text-gray-400";
}

// ฟังก์ชันสร้างวันที่รูปแบบสากล (YYYY-MM-DD) สำหรับปฏิทิน Mini Calendar
function getISOTODAY() {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

// แปลงจาก ค.ศ. (สากล) ไปแสดงผลหน้าจอแถบสีทองเป็น พ.ศ. ของไทย
function formatCEToThaiDisplay(yearCE, monthCE, dayCE) {
    const yearTH = yearCE + 543;
    return `${String(dayCE).padStart(2, '0')}/${String(monthCE).padStart(2, '0')}/${yearTH}`;
}

// สกัดค่าคอลัมน์จากข้อมูล Supabase ป้องกันปัญหาพิมพ์ผิดเว้นวรรค หรือคอลัมน์ชื่อขาด (NaN ป้องกัน)
function getSafeNumber(obj, keysArray) {
    for (let key of keysArray) {
        if (obj[key] !== undefined && obj[key] !== null) {
            let num = parseInt(String(obj[key]).replace(/\D/g, ''), 10);
            if (!isNaN(num)) return num;
        }
    }
    for (let rawKey in obj) {
        if (keysArray.some(k => rawKey.trim().startsWith(k))) {
            let num = parseInt(String(obj[rawKey]).replace(/\D/g, ''), 10);
            if (!isNaN(num)) return num;
        }
    }
    return 1;
}

// ==========================================================================
// 🔮 คอร์หลัก: ประมวลผลดวงเกิดคู่ขนานดวงจรในปฏิทิน 100 ปี
// ==========================================================================
async function calculateTransitHoroscope() {
    const solarDateEl = document.getElementById('solarDate');
    const birthTimeEl = document.getElementById('birthTime');
    const transitDateEl = document.getElementById('transitDate'); 
    const predBox = document.getElementById('predictionBox');
    
    if (!solarDateEl || !birthTimeEl) {
        alert('🚨 ระบบไม่สามารถระบุช่องกรอกข้อมูลในหน้าเว็บได้');
        return;
    }
    
    const dateInput = solarDateEl.value; // วันเกิดพ.ศ. "25/05/2520"
    const timeInput = birthTimeEl.value; // เวลาเกิด "10:51"
    
    // ดึงค่าวันที่สากล YYYY-MM-DD จากช่องปฏิทิน Mini Calendar
    let transitValue = transitDateEl ? transitDateEl.value : "";
    if (!transitValue) {
        transitValue = getISOTODAY();
        if (transitDateEl) transitDateEl.value = transitValue;
    }

    if (dateInput.length < 10 || !timeInput || !timeInput.includes(':')) {
        alert('กรุณากรอก วัน/เดือน/ปี พ.ศ. เกิด ให้ครบถ้วน (เช่น 25/05/2520) และระบุเวลาเกิดครับ');
        return;
    }

    // แปลงฝั่งดวงเกิด (พ.ศ. -> ค.ศ.)
    const [partsDay, partsMonth, partsYear] = dateInput.split('/').map(Number);
    const yearCE = partsYear - 543;
    const formattedISO = `${yearCE}-${String(partsMonth).padStart(2, '0')}-${String(partsDay).padStart(2, '0')}`;
    
    // แปลงฝั่งดวงจร (ค.ศ. จากปฏิทิน -> ตัวแปรคำนวณ)
    const [tYearCE, tMonth, tDay] = transitValue.split('-').map(Number);
    const transISO = `${tYearCE}-${String(tMonth).padStart(2, '0')}-${String(tDay).padStart(2, '0')}`;
    const tYearTH = tYearCE + 543;

    if (predBox) predBox.innerHTML = `⏳ ระบบกำลังคำนวณผังดวงดาวและเชื่อมโยงกรรมจร...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        // ดึงข้อมูลวันเกิดดวงเดิม
        let { data: calendarData, error: calendarErr } = await supabaseClient
            .from('thai_calendar_lookup')
            .select('*')
            .eq('solar_date', formattedISO)
            .maybeSingle();

        if (calendarErr) throw calendarErr;
        if (!calendarData) {
            if (predBox) predBox.innerHTML = `❌ ไม่พบข้อมูลของวันที่ ${dateInput} ในปฏิทินฐานข้อมูล`;
            return;
        }

        // ดึงข้อมูลวันจรปัจจุบันตามจริง
        let { data: transitCalData, error: transitErr } = await supabaseClient
            .from('thai_calendar_lookup')
            .select('*')
            .eq('solar_date', transISO)
            .maybeSingle();

        if (transitErr) throw transitErr;
        if (!transitCalData) {
            if (predBox) predBox.innerHTML = `❌ ไม่พบข้อมูลปฏิทินของวันจรที่ระบุ (${formatCEToThaiDisplay(tYearCE, tMonth, tDay)})`;
            return;
        }

        // 🛠️ ป้องกันบั๊ก NaN ด้วยฟังก์ชัน Safe Checking ดึงเดต้าคอลัมน์เดือนและปีอย่างปลอดภัย
        let thaiMonth = getSafeNumber(calendarData, ['thai_month_number', 'thai_month_numb']);
        let thaiYear = getSafeNumber(calendarData, ['thai_year_number', 'thai_year_numb']);
        let transMonthNum = getSafeNumber(transitCalData, ['thai_month_number', 'thai_month_numb']);
        let transYearNum = getSafeNumber(transitCalData, ['thai_year_number', 'thai_year_numb']);

        // คำนวณอายุย่าง ณ วันจรที่เช็ก
        const currentAgeYang = (tYearTH - partsYear) + 1;

        // คำนวณฐานวันดวงเกิด (กฎโหราศาสตร์เช้ามืด)
        let baseDayOfWeek = new Date(yearCE, partsMonth - 1, partsDay).getDay(); 
        let thaiDay = baseDayOfWeek === 0 ? 1 : baseDayOfWeek + 1;
        const [bHours] = timeInput.split(':').map(Number);
        if (bHours < 6) thaiDay = (thaiDay - 1 === 0) ? 7 : thaiDay - 1;

        // คำนวณฐานวันดวงจร
        let transDayOfWeek = new Date(tYearCE, tMonth - 1, tDay).getDay();
        let thaiTransDay = transDayOfWeek === 0 ? 1 : transDayOfWeek + 1;
        const now = new Date();
        if (now.getHours() < 6 && transitValue === getISOTODAY()) {
            thaiTransDay = (thaiTransDay - 1 === 0) ? 7 : thaiTransDay - 1;
        }

        function generateRow(startNum) {
            let row = [];
            for (let i = 0; i < 7; i++) {
                let num = (startNum + i) % 7;
                row.push(num === 0 ? 7 : num);
            }
            return row;
        }

        // เก็บชุดตัวเลขลงกระดาน
        currentDataRow1 = generateRow(thaiDay);    
        currentDataRow2 = generateRow(thaiMonth);  
        currentDataRow3 = generateRow(thaiYear);   
        currentDataRow4 = [];                      
        for (let i = 0; i < 7; i++) currentDataRow4.push(currentDataRow1[i] + currentDataRow2[i] + currentDataRow3[i]);

        currentDataRow1Trans = generateRow(thaiTransDay);
        currentDataRow2Trans = generateRow(transMonthNum);
        currentDataRow3Trans = generateRow(transYearNum);

        // แสดงสถิติจันทรคติลงบนแถบทองแยกข้อมูลชัดเจนสวยงาม
        let currentDayNameStr = thaiDayNames[transDayOfWeek];
        let birthDayNameStr = thaiDayNames[new Date(yearCE, partsMonth - 1, partsDay).getDay()];
        if (bHours < 6) {
            let bDateObj = new Date(yearCE, partsMonth - 1, partsDay);
            bDateObj.setDate(bDateObj.getDate() - 1);
            birthDayNameStr = thaiDayNames[bDateObj.getDay()];
        }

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
                    <span><strong>วันจรที่ตรวจเช็ก (Transit):</strong> ${currentDayNameStr} ${transitCalData.thai_lunar_text || ""} (${formatCEToThaiDisplay(tYearCE, tMonth, tDay)})</span>
                </div>
            `;
        }

        // คำนวณพิกัดชี้เป้า 🎯 แนวนอน แขว ดิ่ง
        let remainderHorizontal = (currentAgeYang - 1) % 21;
        let horizontalRow = Math.floor(remainderHorizontal / 7) + 1;
        let horizontalCol = remainderHorizontal % 7;

        let targetAgeVertical = currentAgeYang;
        let totalCycleMax = 0;
        for(let i=0; i<7; i++) totalCycleMax += currentDataRow4[i];
        targetAgeVertical = ((targetAgeVertical - 1) % totalCycleMax) + 1;

        let accumulatedAge = 0;
        let verticalCol = 0;
        let verticalRow = 1;

        for (let col = 0; col < 7; col++) {
            if (targetAgeVertical > accumulatedAge && targetAgeVertical <= (accumulatedAge + currentDataRow1[col])) { verticalCol = col; verticalRow = 1; break; }
            accumulatedAge += currentDataRow1[col];
            if (targetAgeVertical > accumulatedAge && targetAgeVertical <= (accumulatedAge + currentDataRow2[col])) { verticalCol = col; verticalRow = 2; break; }
            accumulatedAge += currentDataRow2[col];
            if (targetAgeVertical > accumulatedAge && targetAgeVertical <= (accumulatedAge + currentDataRow3[col])) { verticalCol = col; verticalRow = 3; break; }
            accumulatedAge += currentDataRow3[col];
        }

        // 🎨 เรนเดอร์ตารางเวอร์ชันขยายขนาดช่องใหญ่ขึ้น ขยายฟอนต์เลขดวงจรมุมซ้ายส้มเหลืองเด่นสง่า
        const tableBody = document.getElementById('fortuneTable');
        if (tableBody) {
            tableBody.innerHTML = `
                <!-- 1. แถววัน -->
                <tr class="transition">
                    <td class="p-4 text-xs md:text-sm text-gray-400 text-left font-bold font-sans w-28 border-r border-purple-500/10">1. แถววัน</td>
                    ${currentDataRow1.map((n, i) => {
                        const hasArrow = (horizontalRow === 1 && horizontalCol === i);
                        const hasTarget = (verticalRow === 1 && verticalCol === i);
                        const transStar = currentDataRow1Trans[i];
                        const textClass = getHouseTextColor(row1Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row1Houses[i]}', ${n}, ${transStar}, ${i})" data-star="${n}" data-col="${i}" data-row="1" 
                            class="relative fortune-cell star-cell cell-btn p-5 md:p-6 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <!-- สลักตัวเลขดวงจรดวงใหญ่เด่นชัดที่มุมซ้าย (ตัดคำว่าจรออกแล้ว) -->
                            <div class="absolute top-1.5 left-2 text-sm font-extrabold text-amber-400 select-none">${transStar}</div>
                            <div class="absolute top-1.5 right-1.5 flex gap-0.5 items-center text-xs select-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[11px] md:text-sm font-sans mt-3 mb-1 font-medium ${textClass}">${row1Houses[i]}</div>
                            <div class="text-xl md:text-3xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>

                <!-- 2. แถวเดือน -->
                <tr class="transition">
                    <td class="p-4 text-xs md:text-sm text-gray-400 text-left font-bold font-sans w-28 border-r border-purple-500/10">2. แถวเดือน</td>
                    ${currentDataRow2.map((n, i) => {
                        const hasArrow = (horizontalRow === 2 && horizontalCol === i);
                        const hasTarget = (verticalRow === 2 && verticalCol === i);
                        const transStar = currentDataRow2Trans[i]; // ป้องกัน NaN แถวเดือนเรียบร้อย
                        const textClass = getHouseTextColor(row2Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row2Houses[i]}', ${n}, ${transStar}, ${i})" data-star="${n}" data-col="${i}" data-row="2" 
                            class="relative fortune-cell star-cell cell-btn p-5 md:p-6 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1.5 left-2 text-sm font-extrabold text-amber-400 select-none">${transStar}</div>
                            <div class="absolute top-1.5 right-1.5 flex gap-0.5 items-center text-xs select-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[11px] md:text-sm font-sans mt-3 mb-1 font-medium ${textClass}">${row2Houses[i]}</div>
                            <div class="text-xl md:text-3xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>

                <!-- 3. แถวปี -->
                <tr class="transition">
                    <td class="p-4 text-xs md:text-sm text-gray-400 text-left font-bold font-sans w-28 border-r border-purple-500/10">3. แถวปี</td>
                    ${currentDataRow3.map((n, i) => {
                        const hasArrow = (horizontalRow === 3 && horizontalCol === i);
                        const hasTarget = (verticalRow === 3 && verticalCol === i);
                        const transStar = currentDataRow3Trans[i];
                        const textClass = getHouseTextColor(row3Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row3Houses[i]}', ${n}, ${transStar}, ${i})" data-star="${n}" data-col="${i}" data-row="3" 
                            class="relative fortune-cell star-cell cell-btn p-5 md:p-6 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1.5 left-2 text-sm font-extrabold text-amber-400 select-none">${transStar}</div>
                            <div class="absolute top-1.5 right-1.5 flex gap-0.5 items-center text-xs select-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[11px] md:text-sm font-sans mt-3 mb-1 font-medium ${textClass}">${row3Houses[i]}</div>
                            <div class="text-xl md:text-3xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>

                <!-- 4. ฐานกำลัง -->
                <tr class="bg-amber-500/5 border-t-2 border-amber-500/30">
                    <td class="p-4 text-xs md:text-sm text-amber-400 text-left font-bold font-sans w-28 border-r border-purple-500/10">4. ฐานกำลัง</td>
                    ${currentDataRow4.map((n, i) => `
                        <td onclick="selectCell('base', 'ฐานกำลัง', ${n}, 0, ${i})" data-col="${i}" class="fortune-cell base-cell cell-btn p-5 md:p-6 transition-all duration-200 cursor-pointer">
                            <div class="base-label text-[11px] md:text-xs text-amber-500/60 font-sans mb-1">กำลัง</div>
                            <div class="base-num text-xl md:text-3xl font-black text-amber-300">${n}</div>
                        </td>
                    `).join('')}
                </tr>
            `;
        }

        activeHouseName = row2Houses[verticalCol];
        activeStarNum = currentDataRow2[verticalCol];
        activeTransitStarNum = currentDataRow2Trans[verticalCol];
        activeColIndex = verticalCol;

        selectCell('house', activeHouseName, activeStarNum, activeTransitStarNum, verticalCol);
        
        // ตรวจเช็กสิทธิ์ Role เพื่อควบคุมการล็อกหน้าแท็บ
        checkPackageAccessUI();

    } catch (err) {
        console.error(err);
        alert(`🚨 [ERROR] ไม่สามารถประมวลผลผังดวงชะตาได้`);
    }
}

// ==========================================================================
// 💳 ส่วนควบคุมสิทธิ์การแสดงผลตามสมาชิกระดับ Package Gateway
// ==========================================================================
function checkPackageAccessUI() {
    const staticBtn = document.getElementById('tabStaticBtn');
    const transitBtn = document.getElementById('tabTransitBtn');
    if (!staticBtn || !transitBtn) return;

    if (userSubscriptionRole === 'Free') {
        transitBtn.disabled = true;
        transitBtn.innerHTML = `🔒 ดวงจรรายวัน (Gold+)`;
        transitBtn.className = "flex-1 py-2.5 px-4 text-center text-sm font-medium rounded-md text-gray-500 bg-purple-950/40 cursor-not-allowed opacity-50";
        staticBtn.className = "flex-1 py-2.5 px-4 text-center text-sm font-bold rounded-md text-amber-400 bg-purple-900/40 border border-amber-500/30 w-full";
        if (currentActiveTab === 'transit') switchPredictionTab('static');
    } else {
        transitBtn.disabled = false;
        transitBtn.innerHTML = `⚡ คำทำนายดวงจรรายวัน`;
        switchPredictionTab(currentActiveTab);
    }
}

function switchPredictionTab(tabName) {
    if (tabName === 'transit' && userSubscriptionRole === 'Free') {
        alert(`🌟 ปลดล็อกดวงจรรายวันไอพยากรณ์! 🌟\n\nฟีเจอร์คำทำนายดวงจรย้ายภพและปฏิทินฤกษ์มงคลเฉพาะบุคคลนี้ สงวนไว้สำหรับระดับ Gold และ Diamond เท่านั้นครับ\n\nสมัครสมาชิกเพียง 99 บาท/เดือน พลิกชีวิตรู้ทันจังหวะชะตาได้ทันที! 🚀`);
        return;
    }

    currentActiveTab = tabName;
    const staticBtn = document.getElementById('tabStaticBtn');
    const transitBtn = document.getElementById('tabTransitBtn');
    if (!staticBtn || !transitBtn) return;
    
    staticBtn.className = "flex-1 py-2.5 px-4 text-center text-sm font-medium rounded-md transition duration-200 text-gray-400 hover:text-white";
    transitBtn.className = "flex-1 py-2.5 px-4 text-center text-sm font-medium rounded-md transition duration-200 text-gray-400 hover:text-white";
    
    if (tabName === 'static') {
        staticBtn.classList.add('text-amber-400', 'bg-purple-900/40', 'border', 'border-amber-500/30', 'font-bold');
        loadPrediction('house', activeHouseName, activeStarNum, activeColIndex);
    } else {
        transitBtn.classList.add('text-amber-400', 'bg-purple-900/40', 'border', 'border-amber-500/30', 'font-bold');
        loadPrediction('transit', activeHouseName, activeStarNum, activeColIndex);
    }
}

function selectCell(type, name, number, transNumber, colIndex) {
    activeHouseName = name; activeStarNum = number; activeTransitStarNum = transNumber; activeColIndex = colIndex;
    handleHighlight(type, number, colIndex);
    loadPrediction(currentActiveTab === 'static' ? type : 'transit', name, number, colIndex);
}

function handleHighlight(type, number, colIndex) {
    document.querySelectorAll('.fortune-cell').forEach(el => {
        el.classList.remove('bg-white/10', 'border-white/40', 'ring-1', 'ring-white/20', 'bg-white/20', 'border-white/50');
    });
    document.querySelectorAll('.base-label').forEach(el => el.classList.remove('text-white/80'));
    document.querySelectorAll('.base-num').forEach(el => { el.classList.remove('text-white'); el.classList.add('text-amber-300'); });

    if (type === 'house') {
        document.querySelectorAll(`.star-cell[data-star="${number}"]`).forEach(el => { el.classList.add('bg-white/10', 'border-white/40', 'ring-1', 'ring-white/20'); });
        const row3Match = document.querySelector(`.star-cell[data-row="3"][data-star="${number}"]`);
        if (row3Match) {
            const targetCol = row3Match.getAttribute('data-col');
            const baseCell = document.querySelector(`.base-cell[data-col="${targetCol}"]`);
            if (baseCell) {
                baseCell.classList.add('bg-white/20', 'border-white/50');
                baseCell.querySelector('.base-label').classList.add('text-white/80');
                baseCell.querySelector('.base-num').className = "base-num text-xl md:text-3xl font-black text-white";
            }
        }
    } else {
        const baseCell = document.querySelector(`.base-cell[data-col="${colIndex}"]`);
        if (baseCell) {
            baseCell.classList.add('bg-white/20', 'border-white/50');
            baseCell.querySelector('.base-label').classList.add('text-white/80');
            baseCell.querySelector('.base-num').className = "base-num text-xl md:text-3xl font-black text-white";
        }
        document.querySelectorAll(`.star-cell[data-col="${colIndex}"]`).forEach(el => { el.classList.add('bg-white/10', 'border-white/40', 'ring-1', 'ring-white/20'); });
    }
}

// ==========================================================================
// 📜 ส่วนดึงข้อมูลและประกอบร่างคำทำนาย (Prediction Translation)
// ==========================================================================
async function loadPrediction(type, name, number, colIndex) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    if (!titleBox || !textBox) return;

    const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // ⚡ [คำทำนายดวงจรรายวัน]
    if (type === 'transit') {
        titleBox.innerText = `⏳ กำลังอ่านกระแสดวงดาวจรปะทะชะตาชีวิต...`;
        const birthStarName = starNames[number] || `เลข ${number}`;
        const transitStarName = starNames[activeTransitStarNum] || `เลข ${activeTransitStarNum}`;

        try {
            let { data: transitProp } = await supabaseClient
                .from('house_predictions')
                .select('prediction_text')
                .eq('house_name', name)
                .eq('star_number', activeTransitStarNum)
                .maybeSingle();

            let txtProp = transitProp ? transitProp.prediction_text.replace(/^.*?:\s*/, '') : 'กระแสดวงดาวจรส่งกำลังถึงกันอย่างสงบนิ่ง มุ่งเน้นการตั้งรับและประคองผลลัพธ์ดวงชะตาเดิม';

            titleBox.innerHTML = `⚡ เกณฑ์ดวงจรรายวัน: ภพ ${name} (พลังดาวจรเลข ${activeTransitStarNum})`;
            textBox.innerHTML = `
                <p class="indent-8 text-justify text-gray-300 text-base md:text-lg leading-relaxed">
                    ในวันนี้ เกณฑ์ดวงดาวจรประมวลผลระบุว่ามี **ดาว${transitStarName} (เลข ${activeTransitStarNum})** โคจรเข้ามาสถิตส่งอิทธิพลทับซ้อนอยู่ในโครงสร้าง **ภพ${name}** ของคุณ (ซึ่งมีดาวตั้งรับเดิมคือดาว${birthStarName} เลข ${number})
                </p>
                <p class="indent-8 text-justify text-amber-300/90 text-base md:text-lg leading-relaxed mt-3 pt-3 border-t border-purple-500/10 font-sans">
                    💡 **แนวโน้มเหตุการณ์จร:** ${txtProp} ขอแนะนำให้ปรับการตั้งรับหรือคว้าโอกาสตามจังหวะดาวประจำวันดวงนี้ครับ
                </p>
            `;
        } catch (err) { console.error(err); }
        return;
    }

    // 📜 [คำทำนายพื้นดวงชะตาเดิม]
    titleBox.innerText = `⏳ กำลังร้อยเรียงคลังข้อมูลคำทำนายชะตาชีวิต...`;
    let targetStar = number;
    if (type === 'base') {
        const row3Cell = document.querySelector(`.star-cell[data-row="3"][data-col="${colIndex}"]`);
        if (row3Cell) targetStar = Number(row3Cell.getAttribute('data-star'));
    }

    try {
        const cellR1 = document.querySelector(`.star-cell[data-row="1"][data-star="${targetStar}"]`);
        const cellR2 = document.querySelector(`.star-cell[data-row="2"][data-star="${targetStar}"]`);
        const cellR3 = document.querySelector(`.star-cell[data-row="3"][data-star="${targetStar}"]`);
        const houseR1 = cellR1 ? row1Houses[cellR1.getAttribute('data-col')] : '';
        const houseR2 = cellR2 ? row2Houses[cellR2.getAttribute('data-col')] : '';
        const houseR3 = cellR3 ? row3Houses[cellR3.getAttribute('data-col')] : '';
        let targetBaseNumber = currentDataRow4[colIndex] || null;

        let mirroredStar = undefined;
        if (targetBaseNumber && powerToStar[targetBaseNumber] !== undefined) mirroredStar = powerToStar[targetBaseNumber];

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

        textR1 = textR1.replace(/^.*?:\s*/, ''); textR2 = textR2.replace(/^.*?:\s*/, ''); textR3 = textR3.replace(/^.*?:\s*/, ''); textBase = textBase.replace(/^.*?:\s*/, '');

        if (mirroredStar && mirroredStar !== targetStar && responses.length > 4) {
            let textM1 = responses[4].data ? responses[4].data.prediction_text : '';
            let textM2 = responses[5].data ? responses[5].data.prediction_text : '';
            let textM3 = responses[6].data ? responses[6].data.prediction_text : '';
            textM1 = textM1.replace(/^.*?:\s*/, ''); textM2 = textM2.replace(/^.*?:\s*/, ''); textM3 = textM3.replace(/^.*?:\s*/, '');
            const mirroredStarName = starNames[mirroredStar];
            textMirroredSummary = `ขณะเดียวกัน ชะตาชีวิตสายนี้ยังเกิดเกณฑ์สัมพันธ์แบบสะท้อนเงาเหนี่ยวนำร่วมกับพลังวาสนาของกลุ่มดาว<strong class="text-purple-400">${mirroredStarName} (เลข ${mirroredStar})</strong> ส่งผลให้เกณฑ์ชีวิตมีจุดพลิกผันพลิกฟื้นเชื่อมโยงไปถึงเรื่องราวที่ว่าคุณจะเป็นคน${textM2} อีกทั้งแนวโน้มภารกิจรอบตัวระบุชัดเจนว่า${textM1} และส่งผลให้เป้าหมายบั้นปลายในชีวิตสายสัมพันธ์นี้จะสำเร็จลงตามเกณฑ์พยากรณ์ที่ว่า${textM3} เป็นแรงขับเคลื่อนร่วมกัน`;
        }

        titleBox.innerHTML = `ผลพยากรณ์เจาะลึก: ภพ ${name} (ดาว ${starNames[targetStar] || targetStar} เลข ${number})`;
        textBox.innerHTML = `
            <p class="indent-8 text-justify text-gray-300 text-base md:text-lg leading-relaxed">เกณฑ์ดวงชะตาในสายดาวหลัก<strong>${starNames[targetStar] || targetStar} (เลข ${targetStar})</strong> ชี้ชัดว่าในด้านอุปนิสัยและรากฐานตัวตนของคุณนั้น เป็นคน${textR2} ในขณะเดียวกัน วิถีชีวิตรวมถึงการได้รับการสนับสนุนอุ้มชูจากคนรอบข้างระบุว่า${textR1} ซึ่งกระแสชะตาชีวิตทั้งหมดในจุดนี้ จะนำพาความเป็นไปของคุณให้ส่งผลลัพธ์ปลายทางที่เด่นชัดว่า${textR3}</p>
            <p class="indent-8 text-justify text-gray-300 text-base md:text-lg leading-relaxed mt-3 pt-3 border-t border-purple-500/10">นอกจากนี้ วาสนาความสำเร็จในสายสัมพันธ์ดวงนี้ ยังได้รับการโอบอุ้ม แบกรับ และหนุนนำด้วยอิทธิพลแรงกล้าจากพลังของ<strong>ฐานกำลังเลข ${targetBaseNumber || '?' }</strong> ซึ่งคอยส่งผลส่งเสริมอยู่ว่า${textBase} ${textMirroredSummary}</p>
        `;
    } catch (err) { console.error(err); }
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

// 🛠️ แก้บั๊กเครื่องยนต์ฟอร์แมตเวลา: จัดรูปแบบให้เติมโคลอน (:) อัตโนมัติเมื่อพิมพ์ครบ 4 ตัวเลขทันทีแบบลื่นไหล
function handleTimeInputEvent(e) {
    let val = e.target.value.replace(/\D/g, '');
    if (val.length >= 4) {
        e.target.value = val.slice(0, 2) + ':' + val.slice(2, 4);
    } else {
        e.target.value = val;
    }
}

function initTransitEngine() {
    const solarDateInput = document.getElementById('solarDate');
    const birthTimeInput = document.getElementById('birthTime');
    const transitDateInput = document.getElementById('transitDate');
    const calcBtn = document.getElementById('calculateBtn');

    if (solarDateInput) solarDateInput.addEventListener('input', handleDateInput);
    if (birthTimeInput) birthTimeInput.addEventListener('input', handleTimeInputEvent);
    
    if (transitDateInput) {
        // บังคับให้หน้าเว็บดึงค่าเริ่มต้นปฏิทิน Mini Calendar เป็นวันปัจจุบันเสมอ
        transitDateInput.value = getISOTODAY();
    }

    if (calcBtn) {
        calcBtn.removeEventListener('click', calculateTransitHoroscope);
        calcBtn.addEventListener('click', calculateTransitHoroscope);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTransitEngine);
} else {
    initTransitEngine();
}

window.calculateTransitHoroscope = calculateTransitHoroscope;
window.switchPredictionTab = switchPredictionTab;
window.selectCell = selectCell;