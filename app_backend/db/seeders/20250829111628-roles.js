'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('roles', [
      {
        name: 'Admin',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Service Provider',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Manufacturer',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Customer',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Staff',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ], {});
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('roles', null, {});
  }
};