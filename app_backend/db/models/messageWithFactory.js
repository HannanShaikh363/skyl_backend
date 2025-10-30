module.exports = (sequelize, DataTypes) => {
  const messageWithFactory = sequelize.define(
    "message_with_factory",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      chat_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "chat_with_factory",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      sender_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      media: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
      },
      is_read: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      freezeTableName: true, // ensures table name is exactly "message_with_factory"
      underscored: true,
      timestamps: true,
      indexes: [
        { fields: ["chat_id"] },
        { fields: ["sender_id"] },
      ],
    }
  );

  // Associations
  messageWithFactory.associate = (models) => {
    messageWithFactory.belongsTo(models.users, {
      foreignKey: "sender_id",
      as: "Sender",
    });
    messageWithFactory.belongsTo(models.chatWithFactory, {
      foreignKey: "chat_id",
      as: "Chat",
    });
  };

  return messageWithFactory;
};
