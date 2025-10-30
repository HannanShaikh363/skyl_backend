'use strict';

module.exports = {
  async up (queryInterface, Sequelize) {
    // Get all roles
    const roles = await queryInterface.sequelize.query(
      `SELECT id, name FROM roles;`
    );
    const rolesRows = roles[0];

    // Get all permissions
    const permissions = await queryInterface.sequelize.query(
      `SELECT id, name FROM permissions;`
    );
    const permissionRows = permissions[0];

    const rolePermissions = [];

    // Super Admin → all permissions
    const superAdmin = rolesRows.find(r => r.name === 'Admin');
    if (superAdmin) {
      permissionRows.forEach(p => {
        rolePermissions.push({
          role_id: superAdmin.id,
          permission_id: p.id,
          created_at: new Date(),
          updated_at: new Date()
        });
      });
    }

    // Sub Admin → only list + update
    const subAdmin = rolesRows.find(r => r.name === 'Staff');
    if (subAdmin) {
      permissionRows
        .filter(p => p.name.includes('.list') || p.name.includes('.update'))
        .forEach(p => {
          rolePermissions.push({
            role_id: subAdmin.id,
            permission_id: p.id,
            created_at: new Date(),
            updated_at: new Date()
          });
        });
    }

    // Manufacturer → only orders + chats
    const manufacturer = rolesRows.find(r => r.name === 'Manufacturer');
    if (manufacturer) {
      permissionRows
        .filter(p => p.name.startsWith('orders') || p.name.startsWith('chats') || p.name.startsWith('portfolio'))
        .forEach(p => {
          rolePermissions.push({
            role_id: manufacturer.id,
            permission_id: p.id,
            created_at: new Date(),
            updated_at: new Date()
          });
        });
    }

    // Service Provider → only services + chats
    const serviceProvider = rolesRows.find(r => r.name === 'Service Provider');
    if (serviceProvider) {
      permissionRows
        .filter(p => p.name.startsWith('services') || p.name.startsWith('chats'))
        .forEach(p => {
          rolePermissions.push({
            role_id: serviceProvider.id,
            permission_id: p.id,
            created_at: new Date(),
            updated_at: new Date()
          });
        });
    }

    // Customer → can only create orders, events, tasks, chats
    const customer = rolesRows.find(r => r.name === 'Customer');
    if (customer) {
      permissionRows
        .filter(p => 
          p.name.startsWith('orders.create') || 
          p.name.startsWith('events.create') || 
          p.name.startsWith('tasks.create') || 
          p.name.startsWith('chats') ||
          p.name.startsWith('profile')
        )
        .forEach(p => {
          rolePermissions.push({
            role_id: customer.id,
            permission_id: p.id,
            created_at: new Date(),
            updated_at: new Date()
          });
        });
    }

    return queryInterface.bulkInsert('role_permissions', rolePermissions, {});
  },

  async down (queryInterface, Sequelize) {
    return queryInterface.bulkDelete('role_permissions', null, {});
  }
};
