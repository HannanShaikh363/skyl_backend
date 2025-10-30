module.exports = (sequelize, DataTypes) => {
  const chatWithFactory = sequelize.define(
    "chat_with_factory",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      to: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      from: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      factory_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'factories',
          key: 'id'
        }
      },
      type: {
        type: DataTypes.ENUM("manufacturer", "service_provider"),
        allowNull: true,
      },
      assigned_user: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "SET NULL",
      },
    },
    {
      freezeTableName: true, // ensures table name is exactly chat_with_factory
      underscored: true,
      timestamps: true,
      indexes: [
        { fields: ["to"] },
        { fields: ["from"] },
        { fields: ["assigned_user"] },
      ],
    }
  );

  // 🔗 Associations
  chatWithFactory.associate = (models) => {
    chatWithFactory.belongsTo(models.users, {
      foreignKey: "to",
      as: "ToUser",
    });
    chatWithFactory.belongsTo(models.users, {
      foreignKey: "from",
      as: "FromUser",
    });
    chatWithFactory.belongsTo(models.users, {
      foreignKey: "assigned_user",
      as: "AssignedUser",
    });
    chatWithFactory.hasMany(models.messageWithFactory, {
      foreignKey: "chat_id",
      as: "Messages",
      onDelete: "CASCADE",
    });
    chatWithFactory.belongsTo(models.factories, { foreignKey: "factory_id", as: "factory" });
  };

  return chatWithFactory;
};
