// ==========================================================================
// 🔮 iPayakorn: transit-engine.js (v2.0.0 เวอร์ชันแยกคำทำนาย 3 หมวด + ฟอร์แมตวันไทย)
// ==========================================================================

const row1Houses = ["อัตตะ", "หินะ", "ธนัง", "ปิตา", "มาตา", "โภคา", "มัชฌิมา"];
const row2Houses = ["ตนุ", "กดุมภะ", "สหัชชะ", "พันธุ", "ปุตตะ", "อริ", "ปัตตนิ"];
const row3Houses = ["มรณะ", "สุภะ", "กัมมะ", "ลาภะ", "พยายะ", "ทาสา", "ทาสี"];

const powerToStar = { 6: 1, 15: 2, 8: 3, 17: 4, 19: 5, 21: 6, 10: 7 };
const starNames = { 1: "พระอาทิตย์", 2: "พระจันทร์", 3: "พระอังคาร", 4: "พระพุธ", 5: "พระพฤหัสบดี", 6: "พระศุกร์", 7: "พระเสาร์" };
const thaiDayNames = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];

let currentActiveTab = 'static'; 
let userSubscriptionRole = 'Gold'; 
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

// สร้างรูปแบบวันที่สากล (YYYY-MM-DD) สำหรับปฏิทิน Mini Calendar เบื้องหลัง
function getISOTODAY() {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

// 🎯 ฟังก์ชันแปลงวันที่ ค.ศ. สากล -> แสดงผลในรูปแบบ วัน/เดือน/ปี พ.ศ. หน้าบ้าน
function formatCEToThaiDisplay(yearCE, monthCE, dayCE) {
    const yearTH = yearCE + 543;
    return `${String(dayCE).padStart(2, '0')}/${String(monthCE).padStart(2, '0')}/${yearTH}`;
}

// สกัดค่าตัวเลขจากดาต้าเบสตรง ๆ 
function getSafeNumber(obj, keysArray) {
    for (let key of keysArray) {
        if (obj[key] !== undefined && obj[key] !== null) {
            let num = parseInt(obj[key], 10);
            if (!isNaN(num)) return num;
        }
    }
    return 1;
}

async function calculateTransitHoroscope() {
    const solarDateEl = document.getElementById('solarDate');
    const birthTimeEl = document.getElementById('birthTime');
    const transitDateEl = document.getElementById('transitDate'); 
    const predBox = document.getElementById('predictionBox');
    
    if (!solarDateEl || !birthTimeEl) {
        alert('🚨 ระบบไม่สามารถระบุช่องกรอกข้อมูลในหน้าเว็บได้');
        return;
    }
    
    const dateInput = solarDateEl.value; 
    const timeInput = birthTimeEl.value;
    
    let transitValue = transitDateEl ? transitDateEl.value : "";
    if (!transitValue) {
        transitValue = getISOTODAY();
        if (transitDateEl) transitDateEl.value = transitValue;
    }

    if (dateInput.length < 10 || !timeInput || !timeInput.includes(':')) {
        alert('กรุณากรอก วัน/เดือน/ปี พ.ศ. ให้ครบถ้วน (เช่น 25/05/2520) และระบุเวลาเกิดครับ');
        return;
    }

    const [partsDay, partsMonth, partsYear] = dateInput.split('/').map(Number);
    const yearCE = partsYear - 543;
    const formattedISO = `${yearCE}-${String(partsMonth).padStart(2, '0')}-${String(partsDay).padStart(2, '0')}`;
    
    const [tYearCE, tMonth, tDay] = transitValue.split('-').map(Number);
    const transISO = `${tYearCE}-${String(tMonth).padStart(2, '0')}-${String(tDay).padStart(2, '0')}`;
    const tYearTH = tYearCE + 543;

    if (predBox) predBox.innerHTML = `⏳ ระบบกำลังคำนวณผังดวงดาวและเชื่อมโยงกรรมจร...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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

        // ดึงตัวเลขจาก Column ตรง ๆ ตาม Database ใหม่ ไม่มีการแปลงใด ๆ ทั้งสิ้น
        let thaiMonth = getSafeNumber(calendarData, ['thai_month_number']);
        let thaiYear = getSafeNumber(calendarData, ['thai_year_number']);
        let transMonthNum = getSafeNumber(transitCalData, ['thai_month_number']);
        let transYearNum = getSafeNumber(transitCalData, ['thai_year_number']);

        const currentAgeYang = (tYearTH - partsYear) + 1;

        let baseDayOfWeek = new Date(yearCE, partsMonth - 1, partsDay).getDay(); 
        let thaiDay = baseDayOfWeek === 0 ? 1 : baseDayOfWeek + 1;
        const [bHours] = timeInput.split(':').map(Number);
        if (bHours < 6) thaiDay = (thaiDay - 1 === 0) ? 7 : thaiDay - 1;

        let transDayOfWeek = new Date(tYearCE, tMonth - 1, tDay).getDay();
        let thaiTransDay = transDayOfWeek === 0 ? 1 : transDayOfWeek + 1;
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

        currentDataRow1 = generateRow(thaiDay);    
        currentDataRow2 = generateRow(thaiMonth);  
        currentDataRow3 = generateRow(thaiYear);   
        currentDataRow4 = [];                      
        for (let i = 0; i < 7; i++) currentDataRow4.push(currentDataRow1[i] + currentDataRow2[i] + currentDataRow3[i]);

        currentDataRow1Trans = generateRow(thaiTransDay);
        currentDataRow2Trans = generateRow(transMonthNum);
        currentDataRow3Trans = generateRow(transYearNum);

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

        const tableBody = document.getElementById('fortuneTable');
        if (tableBody) {
            tableBody.innerHTML = `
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
                <tr class="transition">
                    <td class="p-4 text-xs md:text-sm text-gray-400 text-left font-bold font-sans w-28 border-r border-purple-500/10">2. แถวเดือน</td>
                    ${currentDataRow2.map((n, i) => {
                        const hasArrow = (horizontalRow === 2 && horizontalCol === i);
                        const hasTarget = (verticalRow === 2 && verticalCol === i);
                        const transStar = currentDataRow2Trans[i];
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
        checkPackageAccessUI();

    } catch (err) {
        console.error(err);
        alert(`🚨 [ERROR] ไม่สามารถคำนวณผังดวงชะตาได้`);
    }
}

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
        alert(`🌟 ปลดล็อกดวงจรรายวันไอพยากรณ์! 🌟\n\nฟีเจอร์คำทำนายดวงจรย้ายภพสงวนไว้สำหรับระดับ Gold และ Diamond เท่านั้นครับ\n\nสมัครสมาชิกเพียง 99 บาท/เดือน พลิกชะตารู้ทันวันดีร้ายได้ทันที! 🚀`);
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
// 📜 คอร์หลักของคำทำนาย (Stitching Engine แยก 3 หมวดหมู่ การงาน การเงิน ความรัก)
// ==========================================================================
async function loadPrediction(type, name, number, colIndex) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    if (!titleBox || !textBox) return;

    const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // ⚡ [ระบบคำทำนายดวงจรรายวัน: สรุปจบเนื้อหาเนื้อเดียวกัน 3 หมวดหมู่ตามภพหลัก]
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

            titleBox.innerHTML = `⚡ เกณฑ์ดวงจรรายวัน: ภพ ${name} (ดาวจรเลข ${activeTransitStarNum} ชน ดาวเกิดเลข ${number})`;
            
            // ลอจิกการ Stitching จัดระเบียบข้อความดวงจรให้ไหลลื่น แตกกลุ่มเป้าหมาย (งาน เงิน รัก) ตามแกนภพ
            let jobText = "", moneyText = "", loveText = "";

            if (name === "กดุมภะ") {
                moneyText = `เกิดกระแสหมุนเวียนและแรงผลักดันทางการเงินเด่นชัด มีเกณฑ์ได้เงิน ได้ลาภผล หรือได้รับการสนับสนุนที่ดีจากมิตรสหายหรือเพศหญิง การเจรจาดีลผลประโยชน์ระยะสั้นวันนี้ค่อนข้างลงตัว`;
                jobText = `ความคล่องตัวหรือข้อตกลงเรื่องเงินทองที่ราบรื่นในวันนี้ จะช่วยหนุนนำให้การประสานงาน ดีลธุรกิจ หรือแผนงานต่าง ๆ ที่ค้างคาเดินหน้าต่อได้อย่างไม่มีอุปสรรค`;
                loveText = `บรรยากาศความสัมพันธ์มีความสุขสมบูรณ์ ชวนกันใช้เงินซื้อความสุข ของกินของใช้ที่ถูกใจ หรือคนรักให้การดูแลเอาใจใส่คุณเป็นอย่างดี คนโสดมีโอกาสเจอคนสายเปย์เข้ามาอุปถัมภ์`;
            } else if (name === "กัมมะ") {
                jobText = `ภารกิจและการงานโดดเด่นมากในเรื่องของการเจรจา ประสานงาน และการเข้าหาผู้ใหญ่ วันนี้แผนงานที่ต้องใช้ความยืดหยุ่นหรือการประนีประนอมสูงจะผ่านพ้นสำเร็จราบรื่น`;
                moneyText = `การทุ่มเทแรงกายและสร้างผลงานที่โดดเด่นในวันนี้ จะส่งเกณฑ์เหนี่ยวนำให้เกิดช่องทางผลประโยชน์ รายได้เสริม หรือเงินรางวัลพิเศษหลั่งไหลตามเข้ามาในอนาคตอันใกล้`;
                loveText = `ความตั้งใจและความเหนื่อยในการลุยภารกิจของคุณในวันนี้ จะได้รับการยอมรับและเห็นใจจากคนรัก หุ้นส่วนหรือคู่ครองคอยส่งแรงใจหนุนหลังเต็มที่ ช่วยแบ่งเบาความเครียดได้ดี`;
            } else if (name === "ปัตตนิ") {
                loveText = `เกณฑ์ความสัมพันธ์ตกอยู่ในสภาวะที่ต้องระวังความอึดอัดหรือเงียบตึงใส่กัน ต่างคนต่างมีภาระส่วนตัวให้คิดจนอาจทำให้บรรยากาศความรักดูจืดชืด ควรรักษาช่องว่างและให้กำลังใจกัน`;
                jobText = `ความนิ่งหรือบรรยากาศตึงเครียดรอบตัวในวันนี้ ส่งผลให้คุณหันมาโฟกัสลุยงานหนักขึ้น วันนี้เหมาะแก่การสะสางงานด่วนหรืองานยากที่ต้องอาศัยความอดทนและการเก็บอารมณ์สูง`;
                moneyText = `ภาระหน้าที่หรือความรับผิดชอบที่เกิดขึ้นในความสัมพันธ์วันนี้ อาจดึงเอาเกณฑ์รายจ่ายก้อนใหญ่ที่หลีกเลี่ยงไม่ได้ออกมาให้จัดการ ควรชะลอการลงทุนที่มีความเสี่ยงสูงไปก่อน`;
            } else {
                // Default สำหรับภพอื่น ๆ
                jobText = `กระแสดาววันนี้ส่งอิทธิพลให้การงานดำเนินไปตามเป้าหมายแบบเรียบง่าย เน้นการประคองตัวและการทำงานร่วมกันเป็นทีม`;
                moneyText = `รายได้และรายจ่ายหมุนเวียนทรงตัวตามเกณฑ์ปกติ ไม่มีเหตุให้เสียเงินก้อนโต แต่แนะนำให้งดการให้หยิบยืมเงินทองในวันนี้`;
                loveText = `ความสัมพันธ์ดำเนินไปในทิศทางที่เรียบเฉย ต่างคนต่างทำหน้าที่ของตนเองอย่างมั่นคง คนโสดควรมุ่งเน้นดูแลตัวเองเป็นหลัก`;
            }

            textBox.innerHTML = `
                <div class="space-y-4 font-sans text-base md:text-lg">
                    <p class="text-gray-300 leading-relaxed">
                        ในวันนี้ โครงสร้างพลังงานดวงดาวจรวิเคราะห์ระบุว่ามี **ดาว${transitStarName} (เลข ${activeTransitStarNum})** โคจรเข้ามาสถิตทับซ้อนส่งกำลังปะทะอยู่บน **ภพ${name}** ดั้งเดิมของคุณ (ซึ่งมีดาวตั้งรับคือดาว${birthStarName} เลข ${number}) โดยส่งผลร้อยเรียงเกณฑ์ชะตาชีวิตประจำวันแบบเนื้อเดียวกันดังนี้ครับ:
                    </p>
                    <div class="grid grid-cols-1 gap-3.5 pt-2">
                        <div class="bg-purple-950/40 p-3.5 rounded-lg border border-purple-900/40">
                            <span class="font-bold text-amber-400">💼 ด้านการงาน:</span> 
                            <span class="text-gray-300">${jobText}</span>
                        </div>
                        <div class="bg-purple-950/40 p-3.5 rounded-lg border border-purple-900/40">
                            <span class="font-bold text-amber-400">💰 ด้านการเงิน:</span> 
                            <span class="text-gray-300">${moneyText}</span>
                        </div>
                        <div class="bg-purple-950/40 p-3.5 rounded-lg border border-purple-900/40">
                            <span class="font-bold text-amber-400">❤️ ด้านความรัก:</span> 
                            <span class="text-gray-300">${loveText}</span>
                        </div>
                    </div>
                </div>
            `;
        } catch (err) { console.error(err); }
        return;
    }

    // 📜 [ระบบคำทำนายพื้นดวงเดิมดั้งเดิม]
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