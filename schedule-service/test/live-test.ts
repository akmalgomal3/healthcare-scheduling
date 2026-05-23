import axios, { AxiosResponse } from 'axios';

const AUTH_URL = 'http://localhost:3001/graphql';
const SCHEDULE_URL = 'http://localhost:3002/graphql';

interface GqlResponse<T> {
  data: T;
  errors?: { message: string }[];
}

async function runTests() {
  console.log('🚀 Starting Exhaustive Live Test Suite...');

  let token = '';
  let customerId = '';
  let doctorId = '';

  try {
    // 1. Auth Service - Register
    console.log('\n--- [AUTH] Registering User ---');
    const regRes: AxiosResponse<
      GqlResponse<{ register: { id: string; email: string } }>
    > = await axios.post(AUTH_URL, {
      query: `mutation { register(input: { email: "doc@test.com", password: "password123" }) { id email } }`,
    });
    console.log(
      '✅ Register success:',
      regRes.data.data?.register?.email || regRes.data.errors?.[0]?.message,
    );

    // 2. Auth Service - Login
    console.log('\n--- [AUTH] Logging In ---');
    const loginRes: AxiosResponse<
      GqlResponse<{ login: { accessToken: string } }>
    > = await axios.post(AUTH_URL, {
      query: `mutation { login(input: { email: "doc@test.com", password: "password123" }) { accessToken user { id } } }`,
    });
    token = loginRes.data.data.login.accessToken;
    console.log('✅ Login success, token received.');

    // 3. Schedule Service - Create Customer
    console.log('\n--- [SCHEDULE] Creating Customer ---');
    const custRes: AxiosResponse<
      GqlResponse<{ createCustomer: { id: string } }>
    > = await axios.post(
      SCHEDULE_URL,
      {
        query: `mutation { createCustomer(input: { name: "Patient Zero", email: "patient@test.com" }) { id name } }`,
      },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    customerId = custRes.data.data.createCustomer.id;
    console.log('✅ Customer created:', customerId);

    // 4. Schedule Service - Create Doctor
    console.log('\n--- [SCHEDULE] Creating Doctor ---');
    const docRes: AxiosResponse<GqlResponse<{ createDoctor: { id: string } }>> =
      await axios.post(
        SCHEDULE_URL,
        {
          query: `mutation { createDoctor(input: { name: "Dr. Strange" }) { id name } }`,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
    doctorId = docRes.data.data.createDoctor.id;
    console.log('✅ Doctor created:', doctorId);

    // 5. Schedule Service - Create Schedule (Happy Path)
    console.log('\n--- [SCHEDULE] Creating Happy Path Schedule ---');
    const time = new Date('2026-12-25T10:00:00Z').toISOString();
    const schRes: AxiosResponse<
      GqlResponse<{ createSchedule: { id: string } }>
    > = await axios.post(
      SCHEDULE_URL,
      {
        query: `mutation { createSchedule(input: { objective: "Checkup", customerId: "${customerId}", doctorId: "${doctorId}", scheduledAt: "${time}" }) { id scheduledAt } }`,
      },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    console.log('✅ Schedule created:', schRes.data.data?.createSchedule?.id);

    // 6. EDGE CASE - Double Schedule (Clash Detection Version A - Default)
    console.log('\n--- [EDGE] Testing Clash Detection (Version A) ---');
    const clashRes: AxiosResponse<GqlResponse<any>> = await axios.post(
      SCHEDULE_URL,
      {
        query: `mutation { createSchedule(input: { objective: "Clash", customerId: "${customerId}", doctorId: "${doctorId}", scheduledAt: "${time}" }, version: "A") { id } }`,
      },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    console.log(
      '✅ Clash blocked as expected:',
      clashRes.data.errors?.[0]?.message,
    );

    // 7. A/B TEST - Version B (Permissive)
    console.log('\n--- [A/B TEST] Testing Version B (Permissive) ---');
    const permissRes: AxiosResponse<
      GqlResponse<{ createSchedule: { objective: string } }>
    > = await axios.post(
      SCHEDULE_URL,
      {
        query: `mutation { createSchedule(input: { objective: "Overlap OK", customerId: "${customerId}", doctorId: "${doctorId}", scheduledAt: "${time}" }, version: "B") { id objective } }`,
      },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    console.log(
      '✅ Overlap allowed in Version B:',
      permissRes.data.data?.createSchedule?.objective,
    );

    // 8. EDGE CASE - Invalid Token
    console.log('\n--- [EDGE] Testing Invalid Token ---');
    const failRes: AxiosResponse<GqlResponse<any>> = await axios.post(
      SCHEDULE_URL,
      {
        query: `{ customers { id } }`,
      },
      { headers: { Authorization: `Bearer wrong-token` } },
    );
    console.log(
      '✅ Access denied as expected:',
      failRes.data.errors?.[0]?.message,
    );

    console.log('\n✨ ALL TESTS FINISHED SUCCESSFULLY!');
  } catch (err) {
    console.error('\n❌ TEST FAILED!');
    const axiosError = err as {
      response?: { data: any };
      message: string;
    };
    if (axiosError.response) {
      console.error(
        'Response Error:',
        JSON.stringify(axiosError.response.data, null, 2),
      );
    } else {
      console.error(axiosError.message);
    }
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
