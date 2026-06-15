const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

// 🛑 STEP 1: Insert your Supabase Project URL
const supabaseUrl = 'https://maddszwyrdnjcdlaieas.supabase.co'; 

// 🛑 STEP 2: Insert your SERVICE_ROLE key here (NOT the anon key).
// Found in Supabase Dashboard -> Project Settings -> API -> service_role secret.
const supabaseKey = 'YOUR_SERVICE_ROLE_KEY_HERE';

const supabase = createClient(supabaseUrl, supabaseKey);

async function uploadData() {
  try {
    console.log('📖 Reading jamshedpur_mock_data.json...');
    const rawData = fs.readFileSync('jamshedpur_mock_data.json');
    const data = JSON.parse(rawData);

    // Upload Zones
    console.log('📡 Uploading Zones to the cloud...');
    const { error: zoneError } = await supabase
      .from('Zones')
      .insert(data.zones);

    if (zoneError) throw new Error(`Zones Error: ${zoneError.message}`);
    console.log('✅ Zones uploaded successfully!');

    // Upload Officers
    console.log('📡 Uploading Officers to the cloud...');
    const { error: officerError } = await supabase
      .from('Officers')
      .insert(data.officers);

    if (officerError) throw new Error(`Officers Error: ${officerError.message}`);
    console.log('✅ Officers uploaded successfully!');

  } catch (err) {
    console.error('❌ Data Upload Failed:', err.message);
  }
}

// 🛑 STEP 3: The script must actually execute the function!
uploadData();