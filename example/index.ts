import { VTONClient, VTONError } from '../src';
import * as dotenv from 'dotenv';

// Load environment variables (if any .env file exists)
dotenv.config();

async function runDemo() {
  // Initialize SDK. It will read SMD_API_KEY or VTON_API_KEY from process.env by default.
  // Or you can pass it directly: new VTONClient({ apiKey: 'your_key' })
  const client = new VTONClient();

  console.log('--- Snapmydesign SDK Demo ---');

  // 1. Health Check
  try {
    console.log('\nChecking service health...');
    const health = await client.healthCheck();
    console.log('Health check response:', health);
  } catch (error) {
    console.error('Health check failed:', (error as Error).message);
  }

  // Check if API key is configured before doing protected calls
  if (!client.apiKey) {
    console.log('\n⚠️ SMD_API_KEY environment variable is not set.');
    console.log('Skipping protected operations. Configure SMD_API_KEY to run the full flow.');
    return;
  }

  console.log(`\nAPI Key found (starts with: ${client.apiKey.substring(0, 10)}...)`);

  const demoUserId = process.env.SMD_USER_ID || 'user_demo_123';

  // 2. Fetch Credits
  try {
    console.log('\nFetching credit balance...');
    const creditsRes = await client.getUserCredits(demoUserId);
    console.log('Credits Response:', creditsRes.credits);
  } catch (error) {
    console.error('Failed to fetch credits:', (error as Error).message);
  }

  // 3. Upload & Try-On Workflow Demo
  try {
    console.log('\nStarting Try-On Workflow...');

    // In a real application, you'd pass a file path, Buffer, or Blob
    // E.g., await client.uploadImages(demoUserId, ['./my-model.jpg', './new-shirt.png'])
    // Here we show the invocation structure.
    console.log('Step 1: Uploading garments and person reference image...');

    // Let's check if we have placeholder files or create dummy ones for the demo
    const fs = await import('fs');
    const path = await import('path');

    const dummyPersonPath = path.join(__dirname, 'dummy-person.jpg');
    const dummyShirtPath = path.join(__dirname, 'dummy-shirt.jpg');

    if (!fs.existsSync(dummyPersonPath) || fs.readFileSync(dummyPersonPath).toString().startsWith('dummy')) {
      console.log('Downloading a valid person image for the demo...');
      const personResponse = await fetch('https://images.pexels.com/photos/13640704/pexels-photo-13640704.jpeg?auto=compress&cs=tinysrgb&w=300');
      const personBuffer = Buffer.from(await personResponse.arrayBuffer());
      fs.writeFileSync(dummyPersonPath, personBuffer);
    }
    if (!fs.existsSync(dummyShirtPath) || fs.readFileSync(dummyShirtPath).toString().startsWith('dummy')) {
      console.log('Downloading a valid garment image for the demo...');
      const shirtResponse = await fetch('https://images.pexels.com/photos/8532616/pexels-photo-8532616.jpeg?auto=compress&cs=tinysrgb&w=300');
      const shirtBuffer = Buffer.from(await shirtResponse.arrayBuffer());
      fs.writeFileSync(dummyShirtPath, shirtBuffer);
    }

    const uploadRes = await client.uploadImages(demoUserId, [
      dummyPersonPath,
      dummyShirtPath
    ], 1000); // 1000 is the optional target resolution limit
    console.log('Upload successful! Uploaded assets:', uploadRes.uploaded);

    const personUrl = uploadRes.uploaded[0].url;
    const clothesUrl = uploadRes.uploaded[1].url;

    // Step 2: Trigger the try-on generation
    console.log('\nStep 2: Triggering try-on generation...');
    const generationRes = await client.generateTryOn({
      model_name: 'fast', // fast (0.25c), medium (0.50c), quality (1.00c)
      inputClothesImageUrls: [clothesUrl],
      inputPersonImageUrls: [personUrl],
      prompt: 'Put the uploaded shirt on the model person',
      version: 1.1,
      userId: demoUserId,
      metadata: {
        source: 'sdk-demo-cli'
      }
    });

    console.log('Generation completed successfully!');
    console.log('Output Image Urls:', generationRes.outputImageUrls);
    console.log('Credits charged:', generationRes.creditCost);
    console.log('Generation ID:', generationRes.generationId);

    // Clean up local dummy files
    if (fs.existsSync(dummyPersonPath)) fs.unlinkSync(dummyPersonPath);
    if (fs.existsSync(dummyShirtPath)) fs.unlinkSync(dummyShirtPath);

  } catch (error) {
    if (error instanceof VTONError) {
      console.error(`\n❌ SDK Error (${error.name}):`, error.message);
      if (error.statusCode) {
        console.error('HTTP Status Code:', error.statusCode);
      }
    } else {
      console.error('\n❌ Unexpected Error:', (error as Error).message);
    }
  }
}

runDemo();
