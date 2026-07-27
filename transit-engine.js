// ==========================================================================
// 🔮 iPayakorn: transit-engine.js (เวอร์ชันสมบูรณ์แบบ Full Core System)
// ระบบคำนวณผังดวง Combo (ดวงเกิด + ดวงจรมุมซ้ายบน) และระบบล็อกสิทธิ์ตาม Package
// ==========================================================================

// --- รายชื่อภพและชื่อดวงดาวมาตรฐานโหราศาสตร์เลข 7 ตัว ---
const row1Houses = ["อัตตะ", "หินะ", "ธนัง", "ปิตา", "มาตา", "โภคา", "มัชฌิมา"];
const row2Houses = ["ตนุ", "กดุมภะ", "สหัชชะ", "พันธุ", "ปุตตะ", "อริ", "ปัตตนิ"];
const row3Houses = ["มรณะ", "สุภะ", "กัมมะ", "ลาภะ", "พยายะ", "ทาสา", "ทาสี"];

const powerToStar = { 6: 1, 15: 2, 8: 3, 17: 4, 19: 5, 21: 6, 10: 7 };
const starNames = { 1: "พระอาทิตย์", 2: "พระจันทร์", 3: "พระอังคาร", 4: "พระพุธ", 5: "พระพฤหัสบดี", 6: "พระศุกร์", 7: "พระเสาร์" };
const thaiDayNames = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];

// --- ตัวแปร Global สำหรับจำสถานะล่าสุดของแอป ---
let currentActiveTab = 'static'; // 'static' หรือ 'transit'
let userSubscriptionRole = 'Free'; // 🚨 ทดสอบเปลี่ยนเป็น 'Gold' หรือ 'Diamond' ได้ครับ
let activeHouseName = 'ตนุ';
let activeStarNum = 1;
let activeTransitStarNum = 1;
let activeColIndex = 0;

// แถวเดต้าคำนวณดวงชะตาปัจจุบัน (จำค่าไว้เปลี่ยนแท็บคำทำนายไม่ต้องยิงฐานข้อมูลซ้ำ)
let currentDataRow1 = [];
let currentDataRow2 = [];
let currentDataRow3 = [];
let currentDataRow4 = [];
let currentDataRow1Trans = [];
let currentDataRow2Trans = [];
let currentDataRow3Trans = [];

// ฟังก์ชันระบุสีข้อความภพเสีย
function getHouseTextColor(houseName) {
    const badHouses = ["หินะ", "อริ", "มรณะ", "พยายะ"];
    return badHouses.includes(houseName) ? "text-red-400/80" : "text-gray-400";
}

// ==========================================================================
// 🔮 คอร์หลัก: คำนวณผังดวงเกิดผสมดวงจรรายวัน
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
    
    const dateInput = solarDateEl.value; // พ.ศ. เกิด "25/05/2520"
    const timeInput = birthTimeEl.value;
    
    // ตั้งค่า Default วันจรเป็นวันปัจจุบันถ้ายูสเซอร์ไม่ได้เลือกคีย์
    let transitDateInput = transitDateEl ? transitDateEl.value : "";
    if (!transitDateInput) {
        const today = new Date();
        const d = String(today.getDate()).padStart(2, '0');
        const m = String(today.getMonth() + 1).padStart(2, '0');
        const y = today.getFullYear() + 543;
        transitDateInput = `${d}/${m}/${y}`;
        if (transitDateEl) transitDateEl.value = transitDateInput;
    }

    if (dateInput.length < 10 || !timeInput || !timeInput.includes(':')) {
        alert('กรุณากรอก วัน/เดือน/ปี พ.ศ. ให้ครบถ้วน (เช่น 25/05/2520) และระบุเวลาเกิดครับ');
        return;
    }

    if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined') {
        alert('🚨 [ERROR] ไม่พบรหัสเชื่อมต่อฐานข้อมูล โปรดตรวจสอบไฟล์ config.js');
        return;
    }

    // แปลงวันที่ฝั่งดวงเกิด (พ.ศ. -> ค.ศ. YYYY-MM-DD)
    const [partsDay, partsMonth, partsYear] = dateInput.split('/').map(Number);
    const yearCE = partsYear - 543;
    const formattedISO = `${yearCE}-${String(partsMonth).padStart(2, '0')}-${String(partsDay).padStart(2, '0')}`;
    
    // แปลงวันที่ฝั่งดวงจร (พ.ศ. -> ค.ศ. YYYY-MM-DD)
    const [tDay, tMonth, tYear] = transitDateInput.split('/').map(Number);
    const tYearCE = tYear - 543;
    const transISO = `${tYearCE}-${String(tMonth).padStart(2, '0')}-${String(tDay).padStart(2, '0')}`;
    
    if (predBox) predBox.innerHTML = `⏳ ระบบกำลังคำนวณผังดวงดาวและเชื่อมโยงกรรมจร...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        // 1. ดึงข้อมูลดวงเกิดจาก Supabase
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

        // 2. ดึงข้อมูลวันจรปัจจุบันจาก Supabase
        let { data: transitCalData, error: transitErr } = await supabaseClient
            .from('thai_calendar_lookup')
            .select('*')
            .eq('solar_date', transISO)
            .maybeSingle();

        if (transitErr) throw transitErr;
        if (!transitCalData) {
            if (predBox) predBox.innerHTML = `❌ ไม่พบข้อมูลปฏิทินของวันจรที่ระบุ (${transitDateInput})`;
            return;
        }

        // สกัดตัวเลขฐาน (ดึงตรงๆ เนื่องจากเดต้าทำความสะอาดเรียบร้อยแล้ว)
        let thaiMonth = Number(calendarData.thai_month_number);
        let thaiYear = Number(calendarData.thai_year_number);
        let transMonthNum = Number(transitCalData.thai_month_number);
        let transYearNum = Number(transitCalData.thai_year_number);

        // คำนวณอายุย่างปัจจุบัน
        const currentYearTH = tYear; 
        const currentAgeYang = (currentYearTH - partsYear) + 1;

        // คำนวณวันขึ้นกระดานโหร (ดวงเกิด)
        let baseDayOfWeek = new Date(yearCE, partsMonth - 1, partsDay).getDay(); 
        let thaiDay = baseDayOfWeek === 0 ? 1 : baseDayOfWeek + 1;
        const [bHours] = timeInput.split(':').map(Number);
        if (bHours < 6) thaiDay = (thaiDay - 1 === 0) ? 7 : thaiDay - 1;

        // คำนวณวันขึ้นกระดานโหร (วันจร)
        let transDayOfWeek = new Date(tYearCE, tMonth - 1, tDay).getDay();
        let thaiTransDay = transDayOfWeek === 0 ? 1 : transDayOfWeek + 1;
        // กฎย้ายวันหกโมงเช้ากรณีเลือกเช็กดวงจรวันปัจจุบันเรียลไทม์
        const now = new Date();
        if (now.getHours() < 6 && transitDateInput === `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth()+1).padStart(2, '0')}/${now.getFullYear()+543}`) {
            thaiTransDay = (thaiTransDay - 1 === 0) ? 7 : thaiTransDay - 1;
        }

        // ฟังก์ชันลูปเลข 1-7
        function generateRow(startNum) {
            let row = [];
            for (let i = 0; i < 7; i++) {
                let num = (startNum + i) % 7;
                row.push(num === 0 ? 7 : num);
            }
            return row;
        }

        // เก็บค่าชุดกระดานลงสู่ Global Variables
        currentDataRow1 = generateRow(thaiDay);    
        currentDataRow2 = generateRow(thaiMonth);  
        currentDataRow3 = generateRow(thaiYear);   
        currentDataRow4 = [];                      
        for (let i = 0; i < 7; i++) currentDataRow4.push(currentDataRow1[i] + currentDataRow2[i] + currentDataRow3[i]);

        currentDataRow1Trans = generateRow(thaiTransDay);
        currentDataRow2Trans = generateRow(transMonthNum);
        currentDataRow3Trans = generateRow(transYearNum);

        // เรนเดอร์ส่วนหัวกล่องสีทองบอกรายละเอียดข้อมูลดวง
        let currentDayNameStr = thaiDayNames[new Date(tYearCE, tMonth - 1, tDay).getDay()];
        let birthDateObj = new Date(yearCE, partsMonth - 1, partsDay);
        if (bHours < 6) birthDateObj.setDate(birthDateObj.getDate() - 1);
        let birthDayNameStr = thaiDayNames[birthDateObj.getDay()];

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
                    <span><strong>วันจรที่ตรวจเช็ก (Transit):</strong> ${currentDayNameStr} ${transitCalData.thai_lunar_text || ""}</span>
                </div>
            `;
        }

        // คำนวณหาเป้าหมายตำแหน่ง 🎯 และ วิ่งทิศทางดวง ➡️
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

        // 🎨 เรนเดอร์สร้างตาราง HTML แบบเอาดาวจรยัดไว้มุมซ้ายบน
        const tableBody = document.getElementById('fortuneTable');
        if (tableBody) {
            tableBody.innerHTML = `
                <!-- แถวที่ 1: วัน -->
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">1. แถววัน</td>
                    ${currentDataRow1.map((n, i) => {
                        const hasArrow = (horizontalRow === 1 && horizontalCol === i);
                        const hasTarget = (verticalRow === 1 && verticalCol === i);
                        const transStar = currentDataRow1Trans[i];
                        const textClass = getHouseTextColor(row1Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row1Houses[i]}', ${n}, ${transStar}, ${i})" data-star="${n}" data-col="${i}" data-row="1" 
                            class="relative fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1 left-1.5 text-[10px] font-bold text-amber-400/90 select-none">
                                <sub>จร</sub>${transStar}
                            </div>
                            <div class="absolute top-1 right-1 flex gap-0.5 items-center text-[9px] select-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[10px] md:text-xs font-sans mt-2 ${textClass}">${row1Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>

                <!-- แถวที่ 2: เดือน -->
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">2. แถวเดือน</td>
                    ${currentDataRow2.map((n, i) => {
                        const hasArrow = (horizontalRow === 2 && horizontalCol === i);
                        const hasTarget = (verticalRow === 2 && verticalCol === i);
                        const transStar = currentDataRow2Trans[i];
                        const textClass = getHouseTextColor(row2Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row2Houses[i]}', ${n}, ${transStar}, ${i})" data-star="${n}" data-col="${i}" data-row="2" 
                            class="relative fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1 left-1.5 text-[10px] font-bold text-amber-400/90 select-none">
                                <sub>จร</sub>${transStar}
                            </div>
                            <div class="absolute top-1 right-1 flex gap-0.5 items-center text-[9px] select-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[10px] md:text-xs font-sans mt-2 ${textClass}">${row2Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>

                <!-- แถวที่ 3: ปี -->
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">3. แถวปี</td>
                    ${currentDataRow3.map((n, i) => {
                        const hasArrow = (horizontalRow === 3 && horizontalCol === i);
                        const hasTarget = (verticalRow === 3 && verticalCol === i);
                        const transStar = currentDataRow3Trans[i];
                        const textClass = getHouseTextColor(row3Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row3Houses[i]}', ${n}, ${transStar}, ${i})" data-star="${n}" data-col="${i}" data-row="3" 
                            class="relative fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1 left-1.5 text-[10px] font-bold text-amber-400/90 select-none">
                                <sub>จร</sub>${transStar}
                            </div>
                            <div class="absolute top-1 right-1 flex gap-0.5 items-center text-[9px] select-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[10px] md:text-xs font-sans mt-2 ${textClass}">${row3Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>

                <!-- แถวที่ 4: ฐานกำลัง -->
                <tr class="bg-amber-500/5 border-t-2 border-amber-500/30">
                    <td class="p-3 text-xs md:text-sm text-amber-400 text-left font-bold font-sans">4. ฐานกำลัง</td>
                    ${currentDataRow4.map((n, i) => `
                        <td onclick="selectCell('base', 'ฐานกำลัง', ${n}, 0, ${i})" data-col="${i}" class="fortune-cell base-cell cell-btn p-3 transition-all duration-200 cursor-pointer">
                            <div class="base-label text-[10px] md:text-xs text-amber-500/60 font-sans">กำลัง</div>
                            <div class="base-num text-lg md:text-2xl font-black text-amber-300">${n}</div>
                        </td>
                    `).join('')}
                </tr>
            `;
        }

        // เลือกจุดโฟกัสเรนเดอร์คำทำนายเริ่มต้นหลังการโหลดเสร็จ
        activeHouseName = row2Houses[verticalCol];
        activeStarNum = currentDataRow2[verticalCol];
        activeTransitStarNum = currentDataRow2Trans[verticalCol];
        activeColIndex = verticalCol;

        selectCell('house', activeHouseName, activeStarNum, activeTransitStarNum, verticalCol);
        
        // 💳 เรียกตัวกรองสิทธิ์สมาชิก
        checkPackageAccessUI();

    } catch (err) {
        console.error(err);
        alert(`🚨 [ERROR] ไม่สามารถคำนวณผังดวงดาวและเชื่อมต่อระบบฐานข้อมูลได้`);
    }
}

// ==========================================================================
// 💳 ส่วนควบคุมระบบสิทธิ์สมาชิก (Package Roles Gateway)
// ==========================================================================
function checkPackageAccessUI() {
    const staticBtn = document.getElementById('tabStaticBtn');
    const transitBtn = document.getElementById('tabTransitBtn');
    
    if (!staticBtn || !transitBtn) return;

    if (userSubscriptionRole === 'Free') {
        // 🔒 สิทธิ์สายฟรี: ล็อกและพ่นสัญลักษณ์กุญแจ
        transitBtn.disabled = true;
        transitBtn.innerHTML = `🔒 ดวงจรรายวัน (Gold+)`;
        transitBtn.className = "flex-1 py-2.5 px-4 text-center text-sm font-medium rounded-md text-gray-500 bg-purple-950/40 cursor-not-allowed opacity-50";
        staticBtn.className = "flex-1 py-2.5 px-4 text-center text-sm font-bold rounded-md text-amber-400 bg-purple-900/40 border border-amber-500/30 w-full";
        
        if (currentActiveTab === 'transit') {
            switchPredictionTab('static');
        }
    } else {
        // 🔓 สิทธิ์สายเปย์ (Gold/Diamond): เปิดแท็บให้ทำงานอิสระ
        transitBtn.disabled = false;
        transitBtn.innerHTML = `⚡ คำทำนายดวงจรรายวัน`;
        switchPredictionTab(currentActiveTab);
    }
}

function switchPredictionTab(tabName) {
    // ดักจับขู่ขายแพ็กเกจหากสายฟรีพยายามแอบกดทางอ้อม
    if (tabName === 'transit' && userSubscriptionRole === 'Free') {
        alert(`🌟 ปลดล็อกคลังดวงจรรายวันไอพยากรณ์! 🌟\n\nฟีเจอร์คำทำนายดวงจรย้ายภพและฤกษ์มงคลส่วนบุคคลนี้ สงวนไว้สำหรับสมาชิระดับ Gold และ Diamond เท่านั้น\n\nสมัครสมาชิกวันนี้เพียง 99 บาท/เดือน พลิกชะตารู้ทันวันดีวันร้ายได้ทันที! 🚀`);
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

// ==========================================================================
// 📜 ส่วนประมวลผลคำทำนายเจาะลึกจากฐานข้อมูล (Stitching Engine)
// ==========================================================================
function selectCell(type, name, number, transNumber, colIndex) {
    activeHouseName = name;
    activeStarNum = number;
    activeTransitStarNum = transNumber;
    activeColIndex = colIndex;

    handleHighlight(type, number, colIndex);
    loadPrediction(currentActiveTab === 'static' ? type : 'transit', name, number, colIndex);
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
                baseCell.querySelector('.base-num').className = "base-num text-lg md:text-2xl font-black text-white";
            }
        }
    } else {
        const baseCell = document.querySelector(`.base-cell[data-col="${colIndex}"]`);
        if (baseCell) {
            baseCell.classList.add('bg-white/20', 'border-white/50');
            baseCell.querySelector('.base-label').classList.add('text-white/80');
            baseCell.querySelector('.base-num').className = "base-num text-lg md:text-2xl font-black text-white";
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

    const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // ----------------------------------------------------------------------
    // ⚡ [MODE: TRANSIT] แผนคำทำนายดวงจรปะทะดวงเกิด (พระเอกประจำเล่มเงิน Gold)
    // ----------------------------------------------------------------------
    if (type === 'transit') {
        titleBox.innerText = `⏳ กำลังอ่านกระแสดวงดาวจรปะทะชะตาชีวิต...`;
        
        const birthStarName = starNames[number] || `เลข ${number}`;
        const transitStarName = starNames[activeTransitStarNum] || `เลข ${activeTransitStarNum}`;

        try {
            // คิวรีดึงคำทำนายการปะทะกันของดวงดาวจรในตารางทำนายดวงจร
            // (สมมุติเชื่อมโยงดึงเนื้อความสัมพันธ์จากตารางดาวจรชนภพดั้งเดิมของคุณคู่หู)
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
                    ในวันนี้ กระแสดวงดาวจรประมวลผลระบุว่ามี **ดาว${transitStarName} (เลข ${activeTransitStarNum})** โคจรเข้ามาสถิตส่งอิทธิพลแรงกล้าทับซ้อนอยู่ในโครงสร้าง **ภพ${name}** ดั้งเดิมของคุณ (ซึ่งมีดาวตั้งรับคือดาว${birthStarName} เลข ${number})
                </p>
                <p class="indent-8 text-justify text-amber-300/90 text-base md:text-lg leading-relaxed mt-3 pt-3 border-t border-purple-500/10 font-sans">
                    💡 **แนวโน้มเหตุการณ์จร:** ${txtProp} ขอแนะนำให้ฉกฉวยโอกาสหรือระมัดระวังตนตามจังหวะดาวดวงนี้ในชีวิตประจำวันครับ
                </p>
            `;
        } catch (err) {
            console.error(err);
        }
        return;
    }

    // ----------------------------------------------------------------------
    // 📜 [MODE: STATIC] แผนคำทำนายพื้นดวงชะตาเดิม 4 ฐาน (คงลอจิกเดิมของคุณคู่หูไว้)
    // ----------------------------------------------------------------------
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

// ผูกเข้า Global Window
window.calculateTransitHoroscope = calculateTransitHoroscope;
window.switchPredictionTab = switchPredictionTab;
window.checkPackageAccessUI = checkPackageAccessUI;
window.selectCell = selectCell;