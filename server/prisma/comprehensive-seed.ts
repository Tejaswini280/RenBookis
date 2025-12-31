// This file has been refactored to use modular seed files
// Run the new modular seed system instead
(async () => {
  console.log('🌱 Starting comprehensive database seeding...');
  console.log('📦 Using modular seed system...');

  try {
    await import('./seeds/index');
    console.log('🎉 Comprehensive database seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
})();
