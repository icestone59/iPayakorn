// api/predict.js (เวอร์ชันสลับมาใช้ Google Gemini ฟรี 100%)
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { houseName, starNumber, baseNumber } = req.body;
    
    // เปลี่ยนมาดึงรหัสกุญแจของ Gemini แทน
    const apiKey = process.env.GEMINI_API_KEY; 

    if (!apiKey) {
        return res.status(500).json({ error: '🚨 ยังไม่ได้ตั้งค่ารหัส GEMINI_API_KEY บน Vercel' });
    }

    const prompt = `คุณคือโหราจารย์ผู้เชี่ยวชาญศาสตร์เลข 7 ตัว 4 ฐาน 
จงทำนายดวงชะตาเจาะลึกใน ภพ "${houseName}" ที่ตกเลขดาว "${starNumber}" โดยมีฐานกำลังรองรับคือเลข "${baseNumber}" 
จงวิเคราะห์ความหมายให้ออกมาเป็นคำทำนายภาษาไทยที่นุ่มลึก สละสลวย (ความยาวประมาณ 3-4 บรรทัด)`;

    try {
        // ยิงท่อตรงไปที่ Google Gemini API (ใช้โมเดล gemini-1.5-flash ตัวแรงและฟรี)
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: prompt }]
                }]
            })
        });

        const data = await response.json();
        
        if (data.error) {
            return res.status(500).json({ error: `Gemini แจ้งข้อผิดพลาด: ${data.error.message}` });
        }

        // แกะกล่องเอาคำทำนายที่ Gemini ส่งกลับมา
        if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
            const aiPrediction = data.candidates[0].content.parts[0].text;
            return res.status(200).json({ prediction: aiPrediction });
        } else {
            return res.status(500).json({ error: 'โครงสร้างการตอบกลับของ Gemini ผิดปกติ', details: data });
        }

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}