import { expenseSchema } from './src/utils/validationSchemas.ts';

const invalidExpense = {
  amount: -50,
  category: '',
  description: '',
  date: '2025-01-01',
  paymentMethod: 'Invalid Method',
};

const result = expenseSchema.safeParse(invalidExpense);
console.log('Success:', result.success);
if (!result.success) {
  console.log('Issues:', result.error.issues.length);
  result.error.issues.forEach((issue, i) => {
    console.log(`${i+1}: ${issue.path.join('.')}: ${issue.message}`);
  });
}
