'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const modules = [
      'users',
      'roles',
      'orders',
      'services',
      'events',
      'tasks',
      'promotions',
      'brands',
      'reports',
      'chats',
      'portfolio',
      'profile',

    ];

    const actions = ['create', 'list', 'update', 'delete'];

    const permissions = [];

    modules.forEach(module => {
      actions.forEach(action => {
        permissions.push({
          name: `${module}.${action}`,
          created_at: new Date(),
          updated_at: new Date()
        });
      });
    });

    await queryInterface.bulkInsert('permissions', permissions, {});

  },
  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('permissions', null, {});
  }
};